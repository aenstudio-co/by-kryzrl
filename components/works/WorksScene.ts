import * as THREE from 'three'
import { clamp, rand, pick, randomMuted, shuffleInPlace } from '@/lib/util'
import type { Work } from '@/lib/works-data'

/* ═════════════════════════════════════════════════════════════════════════
   MOTION: tweak here. Units are world units (a card is ~1.4 wide).
   ═════════════════════════════════════════════════════════════════════════ */
const CFG = {
  fov: 45,
  distance: 17, // camera distance (also the grid view's distance)
  minDistance: 8,
  maxDistance: 30,
  depth: 6.5, // half-depth of the card volume (z)
  cardWidth: 0.24, // card width as a fraction of visible width at the origin
  scatterSpread: 2.0, // how far apart the start / shuffle layout pushes cards (x card size)
  spread: 1.5, // cards gently push apart while drifting (x card size)
  repel: 2.5, // strength of that push
  drift: [0.25, 0.6], // ambient drift speed range (units/s)
  friction: 1.8, // decay of thrown velocity per second
  bounce: 0.6, // bounce off the volume walls
  throwBoost: 1.0,
  maxSpeed: 30, // units/s cap on a throw
  autoSpin: 0.035, // slow idle camera spin (rad/s), 0 to disable
  facing: 0.65, // scatter: 0 = fixed direction, 1 = always face the camera
  fade: 0.65, // scatter: how much far cards fade toward white
}

const TEX_W = 1024 // max texture width for real images, in px (raise for sharper, costs more memory)
const MAX_LOADS = 6 // files downloading at the same time
const VIDEO_RE = /\.(mp4|webm|mov)$/i // src files matching this play as looping video cards

/** '/works/12.webp' or '/works/12.mp4' -> '/works/thumbs/12.webp' (small preview, see thumbs convention) */
const thumbOf = (src: string) => src.replace(/\/([^/]+)\.(png|jpe?g|webp|mp4|webm|mov)$/i, '/thumbs/$1.webp')

type Mode = 'none' | 'grab' | 'orbit' | 'pinch' | 'scroll'
type View = 'scatter' | 'grid'

interface Card {
  work: Work
  i: number
  color: string
  img: HTMLImageElement | null
  aspect: number
  w: number
  h: number // size in the scatter view
  r: number
  dw: number
  dh: number
  sized: boolean // size currently drawn (eases between views)
  gw: number
  gh: number
  gx: number
  gy: number // size + position in the grid view
  pos: THREE.Vector3
  vel: THREE.Vector3 // thrown velocity (decays)
  target: THREE.Vector3 | null // when set, the card flies here (shuffle / view change)
  dir: THREE.Vector3 // ambient drift direction
  speed: number
  phase: number
  wob: number
  intro: number
  delay: number
  canvas: HTMLCanvasElement
  tex: THREE.Texture
  video: HTMLVideoElement | null
  hires: boolean // the full-size image has been applied
  videoReady: boolean // the video texture has been applied
  mat: THREE.MeshBasicMaterial
  mesh: THREE.Mesh
}

interface Grab {
  card: Card
  plane: THREE.Plane
  offset: THREE.Vector3
  cx: number
  cy: number
  hist: { p: THREE.Vector3; t: number }[]
}

export class WorksScene {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(CFG.fov, 1, 0.1, 200)
  private readonly planeGeo = new THREE.PlaneGeometry(1, 1)
  private readonly raycaster = new THREE.Raycaster()
  private readonly ndc = new THREE.Vector2()
  private readonly tmpV = new THREE.Vector3()
  private readonly tmpV2 = new THREE.Vector3()
  private readonly billboardQ = new THREE.Quaternion()
  private readonly identityQ = new THREE.Quaternion()

  private cards: Card[] = []
  private W = 0
  private H = 0
  private baseW = 1.4
  private box = { x: 3.2, y: 6.5, z: CFG.depth }
  private vis = { w: 7, h: 14 }
  private hover: Card | null = null
  private grab: Grab | null = null
  private time = 0

  // 'scatter' = 3D drifting, 'grid' = Pinterest-style masonry
  private view: View = 'scatter'
  private order: number[]
  private gridScroll = 0
  private gridScrollVel = 0
  private gridMax = 0
  private facingNow = CFG.facing
  private fadeNow = CFG.fade

  // camera orbit state
  private yaw = 0
  private pitch = 0.08
  private yawVel = CFG.autoSpin
  private pitchVel = 0
  private dist = CFG.distance
  private distTarget = CFG.distance

  private pointers = new Map<number, { x: number; y: number }>()
  private mode: Mode = 'none'
  private pinchDist = 0
  private lastMoveT = 0

  private raf = 0
  private last = 0
  private disposed = false
  private running = true // false while another page is showing

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly works: Work[],
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setClearColor(0xffffff, 1)
    this.order = works.map((_, i) => i)

    this.resize()
    this.cards = works.map((w, i) => this.makeCard(w, i))
    this.resize()
    this.layoutScatter(true)
    this.startLoading()

    canvas.addEventListener('pointerdown', this.onPointerDown)
    canvas.addEventListener('pointermove', this.onPointerMove)
    canvas.addEventListener('pointerup', this.onPointerUp)
    canvas.addEventListener('pointercancel', this.onPointerUp)
    canvas.addEventListener('pointerleave', this.onPointerLeave)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    window.addEventListener('resize', this.resize)

    this.last = performance.now()
    this.raf = requestAnimationFrame(this.loop)
  }

  /* ─── public API (used by the toolbar) ─── */

  /** Switch between the 3D scatter and the masonry grid. Returns true when the grid is showing. */
  toggleGrid(): boolean {
    this.endGrab(false)
    this.view = this.view === 'grid' ? 'scatter' : 'grid'
    if (this.view === 'grid') {
      // shortest way back to a straight-on camera
      this.yaw = ((((this.yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI
      this.gridScroll = 0
      this.gridScrollVel = 0
      this.cards.forEach((c) => {
        c.target = null
        c.vel.set(0, 0, 0)
      })
      this.layoutGrid()
    } else {
      this.yawVel = CFG.autoSpin
      this.layoutScatter(false) // cards fly back out into the volume
    }
    return this.view === 'grid'
  }

  /** Grid: new masonry order. Scatter: new random spots in 3D. */
  shuffle() {
    this.endGrab(false)
    if (this.view === 'grid') {
      shuffleInPlace(this.order)
      this.gridScroll = 0
      this.gridScrollVel = 0
      this.layoutGrid()
    } else {
      this.layoutScatter(false)
    }
  }

  /** The scene stays alive between page visits. Inactive = no drawing, videos paused, everything stays loaded. */
  setActive(active: boolean) {
    if (active === this.running) return
    this.running = active
    if (active) {
      this.last = performance.now()
      this.resize()
      this.playVideos()
    } else {
      this.endGrab(false)
      this.pointers.clear()
      this.mode = 'none'
      for (const c of this.cards) c.video?.pause()
    }
  }

  dispose() {
    this.disposed = true
    this.pending = []
    cancelAnimationFrame(this.raf)
    const c = this.canvas
    c.removeEventListener('pointerdown', this.onPointerDown)
    c.removeEventListener('pointermove', this.onPointerMove)
    c.removeEventListener('pointerup', this.onPointerUp)
    c.removeEventListener('pointercancel', this.onPointerUp)
    c.removeEventListener('pointerleave', this.onPointerLeave)
    c.removeEventListener('wheel', this.onWheel)
    window.removeEventListener('resize', this.resize)
    for (const card of this.cards) {
      this.scene.remove(card.mesh)
      if (card.video) {
        card.video.pause()
        card.video.removeAttribute('src')
        card.video.load()
      }
      card.mat.dispose()
      card.tex.dispose()
    }
    this.planeGeo.dispose()
    this.renderer.dispose()
  }

  /* ─── cards ─── */

  private makeCard(work: Work, i: number): Card {
    const canvas = document.createElement('canvas')
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.generateMipmaps = true // smooth when a card is small / far away
    tex.minFilter = THREE.LinearMipmapLinearFilter
    tex.anisotropy = this.renderer.capabilities.getMaxAnisotropy() // sharp when a card is tilted
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(this.planeGeo, mat)

    const card: Card = {
      work,
      i,
      color: randomMuted(),
      img: null,
      aspect: 1,
      w: 1.4,
      h: 1.4,
      r: 0.7,
      dw: 0,
      dh: 0,
      sized: false,
      gw: 1,
      gh: 1,
      gx: 0,
      gy: 0,
      pos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      target: null,
      dir: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(),
      speed: rand(CFG.drift[0], CFG.drift[1]),
      phase: rand(0, Math.PI * 2),
      wob: rand(0.15, 0.4),
      intro: 0,
      delay: 0.1 + i * 0.05,
      canvas,
      tex,
      video: null,
      hires: false,
      videoReady: false,
      mat,
      mesh,
    }
    mesh.userData.card = card
    this.scene.add(mesh)

    this.setAspect(card, work.aspect || pick([0.7, 0.8, 1, 1.25, 1.4]))

    return card
  }

  /* ─── staged loading: the scene shows instantly, media streams in a few files at a time ─── */

  private pending: ((done: () => void) => void)[] = []
  private active = 0

  private enqueue(job: (done: () => void) => void) {
    this.pending.push(job)
    this.pump()
  }

  private pump() {
    while (this.active < MAX_LOADS && this.pending.length && !this.disposed) {
      const job = this.pending.shift()!
      this.active++
      let finished = false
      job(() => {
        if (finished) return
        finished = true
        this.active--
        this.pump()
      })
    }
  }

  /** order: 1) small thumbnails for every card, 2) each card's real file (image or video) in card order.
   *  Videos no longer wait in line behind every image. */
  private startLoading() {
    const withSrc = this.cards.filter((c) => c.work.src)
    for (const c of withSrc) {
      const src = c.work.src as string
      const thumb = c.work.thumb ?? thumbOf(src)
      if (thumb !== src) this.enqueue((done) => this.loadImage(c, thumb, done, true))
    }
    for (const c of withSrc) {
      const src = c.work.src as string
      if (VIDEO_RE.test(src)) this.enqueue((done) => this.loadVideo(c, src, done))
      else this.enqueue((done) => this.loadImage(c, src, done, false))
    }
  }

  private loadImage(card: Card, src: string, done: () => void, isThumb: boolean) {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => {
      const apply = () => {
        const skip = this.disposed || card.videoReady || (isThumb && card.hires)
        if (!skip) {
          card.img = img
          if (!isThumb) card.hires = true
          this.setAspect(card, img.naturalWidth / img.naturalHeight)
        }
        done()
      }
      ;(img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(apply)
    }
    img.onerror = () => {
      if (!isThumb) console.warn('Could not load', src) // a missing thumbnail is fine, the full image still loads
      done()
    }
    img.src = src
  }

  /** mp4 / webm cards: a muted, looping <video> used as the card's texture. Shows the thumbnail until it loads. */
  private loadVideo(card: Card, src: string, done: () => void) {
    const video = document.createElement('video')
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    video.setAttribute('muted', '')
    video.setAttribute('playsinline', '')
    card.video = video
    const timer = window.setTimeout(done, 15000) // never let a slow video block the queue

    // 'loadeddata' = the first frame is ready, so the card never flashes black
    video.addEventListener('loadeddata', () => {
      window.clearTimeout(timer)
      if (this.disposed || !video.videoWidth) return done()
      const vt = new THREE.VideoTexture(video)
      vt.colorSpace = THREE.SRGBColorSpace
      vt.minFilter = THREE.LinearFilter
      vt.generateMipmaps = false
      card.tex.dispose()
      card.tex = vt
      card.mat.map = vt
      card.mat.needsUpdate = true
      card.videoReady = true
      card.aspect = clamp(video.videoWidth / video.videoHeight, 0.55, 1.8)
      this.layoutCard(card)
      this.layoutGrid()
      if (this.running) video.play().catch(() => {}) // some phones wait for the first touch, see playVideos()
      done()
    }, { once: true })
    video.addEventListener('error', () => {
      window.clearTimeout(timer)
      console.warn('Could not load', src)
      done()
    })
    video.src = src
    video.load()
  }

  /** start any video that the browser refused to autoplay (called on the first touch / click) */
  private playVideos() {
    for (const c of this.cards) if (c.video && c.video.paused) c.video.play().catch(() => {})
  }

  private frustum = new THREE.Frustum()
  private projView = new THREE.Matrix4()
  private sphere = new THREE.Sphere()
  private frame = 0

  /** only videos that are on screen keep playing, the rest pause (saves a lot of decoding work) */
  private cullVideos() {
    this.projView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projView)
    for (const c of this.cards) {
      const v = c.video
      if (!v || !c.videoReady) continue
      this.sphere.center.copy(c.pos)
      this.sphere.radius = Math.max(c.dw, c.dh)
      const visible = c.intro > 0.05 && this.frustum.intersectsSphere(this.sphere)
      if (visible && v.paused) v.play().catch(() => {})
      else if (!visible && !v.paused) v.pause()
    }
  }

  private drawCard(c: Card) {
    const ctx = c.canvas.getContext('2d')
    if (!ctx) return
    const { width: w, height: h } = c.canvas
    if (c.img) {
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(c.img, 0, 0, w, h)
      return
    }
    ctx.fillStyle = c.color
    ctx.fillRect(0, 0, w, h)
  }

  private setAspect(c: Card, aspect: number) {
    c.aspect = clamp(aspect, 0.55, 1.8)
    const tw = c.img ? Math.min(TEX_W, c.img.naturalWidth || TEX_W) : 64 // never bigger than the file; placeholders stay tiny
    c.canvas.width = tw
    c.canvas.height = Math.round(tw / c.aspect)
    this.drawCard(c)
    c.tex.dispose()
    c.tex.needsUpdate = true
    this.layoutCard(c)
    if (this.cards.length === this.works.length) this.layoutGrid() // an image just loaded: re-flow the grid
  }

  private layoutCard(c: Card) {
    const area = this.baseW * this.baseW * 1.15 // equal visual weight across aspects
    c.w = Math.sqrt(area * c.aspect)
    c.h = c.w / c.aspect
    c.r = 0.5 * Math.sqrt(c.w * c.h)
    if (!c.sized) {
      c.dw = c.w
      c.dh = c.h
      c.sized = true
    }
  }

  /* ─── layouts ─── */

  /** Pinterest-style masonry: each card goes in the shortest column. */
  private layoutGrid() {
    if (!this.cards.length || !this.H) return
    const { W, H, vis } = this
    const ppw = vis.h / H // world units per css px
    const uPx = Math.min(W, 430) / 1012 // css px per mockup px
    const cols = W < 600 ? 2 : W < 1000 ? 3 : 4
    const m = vis.w * 0.015 // side margin
    const g = vis.w * 0.01 // gap between cards
    const colW = (vis.w - 2 * m - (cols - 1) * g) / cols
    const heights = new Array<number>(cols).fill(0)
    // clear of the nav pill (it is bigger and higher on desktop)
    const d = clamp(Math.min(W / 1920, H / 1080), 0.8, 1.3) // desktop unit, same formula as --d in globals.css
    const topPx = W >= 900 ? 130 * d + 24 : 250 * uPx
    const topPad = topPx * ppw
    const botPad = (W >= 900 ? 220 : 250) * uPx * ppw // clear of the toolbar
    const top = vis.h / 2 - topPad

    this.order.forEach((idx) => {
      const c = this.cards[idx]
      let k = 0
      for (let j = 1; j < cols; j++) if (heights[j] < heights[k]) k = j
      c.gw = colW
      c.gh = colW / c.aspect
      c.gx = -vis.w / 2 + m + k * (colW + g) + colW / 2
      c.gy = top - heights[k] - c.gh / 2
      heights[k] += c.gh + g
    })
    const content = Math.max(...heights)
    this.gridMax = Math.max(0, content - (vis.h - topPad - botPad))
    this.gridScroll = clamp(this.gridScroll, 0, this.gridMax)
  }

  private clampToBox(p: THREE.Vector3, c: Card) {
    const lx = Math.max(this.box.x - c.w / 2, 0.2)
    const ly = Math.max(this.box.y - c.h / 2, 0.2)
    p.x = clamp(p.x, -lx, lx)
    p.y = clamp(p.y, -ly, ly)
    p.z = clamp(p.z, -this.box.z, this.box.z)
  }

  /** Spread cards through the 3D volume. initial = place instantly, otherwise fly there. */
  private layoutScatter(initial: boolean) {
    const { cards, box } = this
    const pts = cards.map(
      (c) =>
        new THREE.Vector3(
          rand(-1, 1) * Math.max(box.x - c.w / 2, 0.2),
          rand(-1, 1) * Math.max(box.y - c.h / 2, 0.2),
          rand(-1, 1) * box.z,
        ),
    )
    for (let it = 0; it < 80; it++) {
      for (let a = 0; a < cards.length; a++) {
        for (let b = a + 1; b < cards.length; b++) {
          this.tmpV.subVectors(pts[b], pts[a])
          const d = this.tmpV.length() || 0.001
          const min = (cards[a].r + cards[b].r) * CFG.scatterSpread
          if (d < min) {
            this.tmpV.multiplyScalar(((min - d) * 0.5) / d)
            pts[a].sub(this.tmpV)
            pts[b].add(this.tmpV)
          }
        }
      }
      pts.forEach((p, i) => this.clampToBox(p, cards[i]))
    }
    cards.forEach((c, i) => {
      c.dir.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize()
      c.vel.set(0, 0, 0)
      if (initial) {
        c.pos.copy(pts[i])
        c.target = null
      } else {
        c.target = pts[i]
      }
    })
  }

  private keepInside(c: Card) {
    const lim = {
      x: Math.max(this.box.x - c.w / 2, 0.2),
      y: Math.max(this.box.y - c.h / 2, 0.2),
      z: this.box.z,
    }
    for (const a of ['x', 'y', 'z'] as const) {
      const L = lim[a]
      if (c.pos[a] > L) {
        c.pos[a] = L
        if (c.vel[a] > 0) c.vel[a] *= -CFG.bounce
        if (c.dir[a] > 0) c.dir[a] *= -1
      }
      if (c.pos[a] < -L) {
        c.pos[a] = -L
        if (c.vel[a] < 0) c.vel[a] *= -CFG.bounce
        if (c.dir[a] < 0) c.dir[a] *= -1
      }
    }
  }

  /** In the scatter view cards softly keep their distance, so the field stays spread out. */
  private repel(dt: number) {
    const { cards } = this
    for (let a = 0; a < cards.length; a++) {
      for (let b = a + 1; b < cards.length; b++) {
        const p = cards[a]
        const q = cards[b]
        if (p.target || q.target) continue
        this.tmpV.subVectors(q.pos, p.pos)
        const d = this.tmpV.length()
        const min = (p.r + q.r) * CFG.spread
        if (d < min && d > 1e-4) {
          this.tmpV.multiplyScalar(((min - d) * CFG.repel * dt * 0.5) / d)
          if (!(this.grab && this.grab.card === p)) p.pos.sub(this.tmpV)
          if (!(this.grab && this.grab.card === q)) q.pos.add(this.tmpV)
        }
      }
    }
  }

  /* ─── sizing ─── */

  private resize = () => {
    this.W = window.innerWidth
    this.H = window.innerHeight
    this.renderer.setSize(this.W, this.H, false)
    this.camera.aspect = this.W / this.H
    this.camera.updateProjectionMatrix()

    // size the volume and the cards from what is visible at the origin
    this.vis.h = 2 * CFG.distance * Math.tan(THREE.MathUtils.degToRad(CFG.fov / 2))
    this.vis.w = this.vis.h * this.camera.aspect
    this.baseW = clamp(this.vis.w * CFG.cardWidth, 1.1, 2.4)
    this.box.x = Math.max(2.6, this.vis.w * 0.5 * 0.98)
    this.box.y = this.vis.h * 0.5 * 0.95
    this.box.z = CFG.depth
    this.cards.forEach((c) => this.layoutCard(c))
    this.layoutGrid()
    if (this.view === 'scatter') this.cards.forEach((c) => this.keepInside(c))
  }

  /* ─── pointer: grab a card, orbit on empty space, pinch / wheel to zoom, drag to scroll the grid ─── */

  private setNdc(cx: number, cy: number) {
    const r = this.canvas.getBoundingClientRect()
    this.ndc.set(((cx - r.left) / r.width) * 2 - 1, -(((cy - r.top) / r.height) * 2 - 1))
  }

  private pickCard(cx: number, cy: number): { card: Card; point: THREE.Vector3 } | null {
    this.setNdc(cx, cy)
    this.raycaster.setFromCamera(this.ndc, this.camera)
    const hits = this.raycaster.intersectObjects(
      this.cards.map((c) => c.mesh),
      false,
    )
    for (const h of hits) {
      const c = h.object.userData.card as Card
      if (c.intro > 0.3) return { card: c, point: h.point }
    }
    return null
  }

  private startGrab(hit: { card: Card; point: THREE.Vector3 }, cx: number, cy: number) {
    const c = hit.card
    const normal = this.camera.getWorldDirection(new THREE.Vector3())
    this.grab = {
      card: c,
      plane: new THREE.Plane().setFromNormalAndCoplanarPoint(normal, hit.point),
      offset: c.pos.clone().sub(hit.point),
      cx,
      cy,
      hist: [{ p: c.pos.clone(), t: performance.now() }],
    }
    c.vel.set(0, 0, 0)
    c.target = null
    this.mode = 'grab'
    this.canvas.style.cursor = 'grabbing'
  }

  private endGrab(throwIt: boolean) {
    const g = this.grab
    if (!g) return
    const c = g.card
    const h = g.hist
    if (throwIt && h.length >= 2) {
      const a = h[0]
      const b = h[h.length - 1]
      const dt = (b.t - a.t) / 1000
      if (dt > 0.001 && performance.now() - b.t < 80) {
        c.vel.subVectors(b.p, a.p).multiplyScalar(CFG.throwBoost / dt)
        if (c.vel.length() > CFG.maxSpeed) c.vel.setLength(CFG.maxSpeed)
      }
    }
    this.grab = null
    this.canvas.style.cursor = this.hover ? 'grab' : 'default'
  }

  private onPointerDown = (e: PointerEvent) => {
    this.playVideos()
    this.canvas.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    this.lastMoveT = performance.now()

    if (this.view === 'grid') {
      // grid view: drag to scroll
      this.mode = 'scroll'
      this.gridScrollVel = 0
      return
    }
    if (this.pointers.size === 2) {
      // second finger: pinch zoom
      this.endGrab(false)
      const [a, b] = [...this.pointers.values()]
      this.pinchDist = Math.hypot(a.x - b.x, a.y - b.y)
      this.mode = 'pinch'
      return
    }
    const hit = this.pickCard(e.clientX, e.clientY)
    if (hit) {
      this.startGrab(hit, e.clientX, e.clientY)
    } else {
      this.mode = 'orbit'
      this.yawVel = 0
      this.pitchVel = 0
    }
  }

  private onPointerMove = (e: PointerEvent) => {
    const p = this.pointers.get(e.pointerId)
    if (!p) {
      // mouse hover only
      if (e.pointerType === 'mouse') {
        const hit = this.pickCard(e.clientX, e.clientY)
        this.hover = hit ? hit.card : null
        this.canvas.style.cursor = hit ? (this.view === 'grid' ? 'default' : 'grab') : 'default'
      }
      return
    }
    const dx = e.clientX - p.x
    const dy = e.clientY - p.y
    p.x = e.clientX
    p.y = e.clientY
    const now = performance.now()
    const dtm = Math.max((now - this.lastMoveT) / 1000, 0.008)
    this.lastMoveT = now

    if (this.mode === 'scroll') {
      const ppw = this.vis.h / this.H
      this.gridScroll = clamp(this.gridScroll - dy * ppw, 0, this.gridMax)
      this.gridScrollVel += ((-dy * ppw) / dtm - this.gridScrollVel) * 0.5
    } else if (this.mode === 'grab' && this.grab) {
      this.grab.cx = e.clientX
      this.grab.cy = e.clientY
    } else if (this.mode === 'orbit') {
      this.yaw -= dx * 0.006
      this.pitch = clamp(this.pitch + dy * 0.006, -1.0, 1.0)
      this.yawVel += ((-dx * 0.006) / dtm - this.yawVel) * 0.5
      this.pitchVel += ((dy * 0.006) / dtm - this.pitchVel) * 0.5
    } else if (this.mode === 'pinch' && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (this.pinchDist > 0) {
        this.distTarget = clamp(this.distTarget * (this.pinchDist / d), CFG.minDistance, CFG.maxDistance)
      }
      this.pinchDist = d
    }
  }

  private onPointerUp = (e: PointerEvent) => {
    if (!this.pointers.has(e.pointerId)) return
    this.pointers.delete(e.pointerId)
    if (this.mode === 'grab') this.endGrab(true)
    if (this.pointers.size === 0) this.mode = 'none'
    else if (this.mode === 'pinch' && this.pointers.size < 2) this.mode = 'none'
  }

  private onPointerLeave = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && this.mode === 'none') {
      this.hover = null
      this.canvas.style.cursor = 'default'
    }
  }

  private onWheel = (e: WheelEvent) => {
    e.preventDefault()
    if (this.view === 'grid') {
      this.gridScroll = clamp(this.gridScroll + e.deltaY * (this.vis.h / this.H), 0, this.gridMax)
      this.gridScrollVel = 0
    } else {
      this.distTarget = clamp(this.distTarget * Math.exp(e.deltaY * 0.0012), CFG.minDistance, CFG.maxDistance)
    }
  }

  /* ─── simulation ─── */

  private updateCamera(dt: number) {
    if (this.view === 'grid') {
      // ease back to a straight-on view
      const k = 1 - Math.exp(-5 * dt)
      this.yaw += (0 - this.yaw) * k
      this.pitch += (0 - this.pitch) * k
      this.yawVel = 0
      this.pitchVel = 0
      this.distTarget = CFG.distance
    } else if (this.mode !== 'orbit') {
      this.yaw += this.yawVel * dt
      this.pitch = clamp(this.pitch + this.pitchVel * dt, -1.0, 1.0)
      this.yawVel += (CFG.autoSpin - this.yawVel) * (1 - Math.exp(-1.5 * dt))
      this.pitchVel *= Math.exp(-3 * dt)
    }
    this.dist += (this.distTarget - this.dist) * (1 - Math.exp(-8 * dt))
    this.camera.position.set(
      this.dist * Math.sin(this.yaw) * Math.cos(this.pitch),
      this.dist * Math.sin(this.pitch),
      this.dist * Math.cos(this.yaw) * Math.cos(this.pitch),
    )
    this.camera.lookAt(0, 0, 0)
    this.camera.updateMatrixWorld()
  }

  private step(dt: number) {
    this.time += dt
    this.updateCamera(dt)

    const grid = this.view === 'grid'
    this.facingNow += ((grid ? 1 : CFG.facing) - this.facingNow) * (1 - Math.exp(-4 * dt))
    this.fadeNow += ((grid ? 0 : CFG.fade) - this.fadeNow) * (1 - Math.exp(-4 * dt))

    if (grid && this.mode !== 'scroll') {
      // scroll inertia
      this.gridScroll += this.gridScrollVel * dt
      this.gridScrollVel *= Math.exp(-3 * dt)
      if (this.gridScroll < 0 || this.gridScroll > this.gridMax) {
        this.gridScroll = clamp(this.gridScroll, 0, this.gridMax)
        this.gridScrollVel = 0
      }
    }

    for (const c of this.cards) {
      c.intro = clamp((this.time - c.delay) / 0.6, 0, 1)

      // size eases between the scatter size and the grid column width
      const tw = grid ? c.gw : c.w
      const th = grid ? c.gh : c.h
      const ks = 1 - Math.exp(-9 * dt)
      c.dw += (tw - c.dw) * ks
      c.dh += (th - c.dh) * ks

      if (grid) {
        const rate = 1 - Math.exp(-(8 + (c.i % 4) * 1.5) * dt)
        c.pos.x += (c.gx - c.pos.x) * rate
        c.pos.y += (c.gy + this.gridScroll - c.pos.y) * rate
        c.pos.z += (0 - c.pos.z) * rate
        continue
      }

      const g = this.grab
      if (g && g.card === c) {
        this.setNdc(g.cx, g.cy)
        this.raycaster.setFromCamera(this.ndc, this.camera)
        if (this.raycaster.ray.intersectPlane(g.plane, this.tmpV)) {
          this.tmpV.add(g.offset)
          const k = 1 - Math.exp(-28 * dt)
          this.tmpV2.copy(c.pos).lerp(this.tmpV, k) // next position
          c.pos.copy(this.tmpV2)
        }
        const now = performance.now()
        g.hist.push({ p: c.pos.clone(), t: now })
        while (g.hist.length > 2 && now - g.hist[0].t > 100) g.hist.shift()
        this.keepInside(c)
        continue
      }

      if (c.target) {
        // flying to a new spot
        const rate = 1 - Math.exp(-(4 + (c.i % 5) * 0.6) * dt)
        c.pos.lerp(c.target, rate)
        if (c.pos.distanceTo(c.target) < 0.05) c.target = null
        continue
      }

      // ambient drift (slowly breathing speed) + thrown velocity
      const s = c.speed * (0.65 + 0.35 * Math.sin(this.time * c.wob + c.phase))
      c.pos.addScaledVector(c.dir, s * dt)
      c.pos.addScaledVector(c.vel, dt)
      c.vel.multiplyScalar(Math.exp(-CFG.friction * dt))
      if (c.vel.lengthSq() < 0.0004) c.vel.set(0, 0, 0)
      // let the drift direction wander a little so paths don't feel like straight lines
      c.dir.x += Math.sin(this.time * 0.31 + c.phase) * 0.12 * dt
      c.dir.y += Math.cos(this.time * 0.27 + c.phase * 1.3) * 0.12 * dt
      c.dir.z += Math.sin(this.time * 0.23 + c.phase * 0.7) * 0.12 * dt
      c.dir.normalize()
      this.keepInside(c)
    }

    if (!grid) this.repel(dt)
  }

  private draw() {
    // scatter: cards stay mostly flat to the screen but tilt with the camera. grid: exactly flat.
    this.billboardQ.copy(this.identityQ).slerp(this.camera.quaternion, this.facingNow)
    for (const c of this.cards) {
      c.mesh.position.copy(c.pos)
      c.mesh.quaternion.copy(this.billboardQ)
      c.mesh.scale.set(c.dw, c.dh, 1)
      // far cards fade toward white: the one depth cue, no shadows or fog
      const d = this.camera.position.distanceTo(c.pos)
      const t = clamp((d - (this.dist - 5)) / 12, 0, 1)
      c.mat.opacity = c.intro * (1 - t * this.fadeNow)
    }
    this.renderer.render(this.scene, this.camera)
    if (++this.frame % 15 === 0) this.cullVideos()
  }

  private loop = (now: number) => {
    if (this.disposed) return
    const dt = Math.min((now - this.last) / 1000, 1 / 30)
    this.last = now
    if (this.running) {
      if (dt > 0) this.step(dt)
      this.draw()
    }
    this.raf = requestAnimationFrame(this.loop)
  }
}