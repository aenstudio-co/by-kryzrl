'use client'

import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { SLIDES } from '@/lib/slides'
import { Sheet, Section, Text, SheetList } from '../Sheet'
import styles from './HomeCarousel.module.css'

const SHIFT = 26 // px the card + sheet slide while changing slides
const VIDEO_RE = /\.(mp4|webm|mov)$/i

// Kept outside the component, so it survives going to another page and coming back:
// the slide you were on, what is already loaded, and the video / image elements themselves.
const saved = { slide: 0, warm: false, mounted: [0] as number[] }
const videoPool = new Map<string, HTMLVideoElement>()
const imagePool = new Map<string, HTMLImageElement>()

function getVideo(src: string): HTMLVideoElement {
  let v = videoPool.get(src)
  if (!v) {
    v = document.createElement('video')
    v.muted = true
    v.loop = true
    v.playsInline = true
    v.preload = 'auto'
    v.setAttribute('muted', '')
    v.setAttribute('playsinline', '')
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block'
    v.src = src
    videoPool.set(src, v)
  }
  return v
}

/** A video that is kept alive in videoPool: leaving the page only detaches it, so coming back shows it at once. */
function PooledVideo({
  src,
  className,
  playing,
  onReady,
}: {
  src: string
  className: string
  playing: boolean
  onReady: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const v = getVideo(src)
    video.current = v
    el.appendChild(v)
    if (v.readyState >= 2) onReady()
    else v.addEventListener('loadeddata', onReady, { once: true })
    return () => {
      v.removeEventListener('loadeddata', onReady)
      v.pause()
      v.remove()
      video.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src])

  useEffect(() => {
    const v = video.current
    if (!v) return
    if (playing) v.play().catch(() => {})
    else v.pause()
  }, [playing])

  return <div ref={host} className={className} />
}

export default function HomeCarousel() {
  const [slide, setSlide] = useState(saved.slide)
  // true once the first slide is ready; then the other slides' media loads in the background
  const [warm, setWarm] = useState(saved.warm)
  // which slides have their media in the page: the first one, then only the neighbours of the current slide
  const [mounted, setMounted] = useState<number[]>(saved.mounted)
  const cardRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const incoming = useRef(0)
  const swipeX = useRef<number | null>(null)

  const animated = () => [cardRef.current, sheetRef.current].filter((el): el is HTMLDivElement => !!el)

  const goTo = (target: number, dir?: number) => {
    const i = (target + SLIDES.length) % SLIDES.length
    if (i === slide || busy.current) return
    busy.current = true
    const d = dir ?? (i > slide ? 1 : -1)
    incoming.current = d
    Promise.all(
      animated().map(
        (el) =>
          el.animate(
            [
              { opacity: 1, transform: 'translateX(0)' },
              { opacity: 0, transform: `translateX(${-d * SHIFT}px)` },
            ],
            { duration: 140, easing: 'ease-in', fill: 'forwards' },
          ).finished,
      ),
    )
      .then(() => setSlide(i))
      .catch(() => {
        busy.current = false
      })
  }

  // safety net: start the background loading even if the first slide's load event was missed
  useEffect(() => {
    const t = window.setTimeout(() => setWarm(true), 2500)
    return () => window.clearTimeout(t)
  }, [])

  // once the first slide is ready, also load the slide before and after the current one (not all of them at once)
  useEffect(() => {
    if (!warm) return
    const n = SLIDES.length
    setMounted((m) => {
      const next = Array.from(new Set([...m, slide, (slide + 1) % n, (slide - 1 + n) % n]))
      return next.length === m.length ? m : next
    })
  }, [warm, slide])

  // remember where we are for when the page is opened again
  useEffect(() => {
    saved.slide = slide
    saved.warm = warm
    saved.mounted = mounted
  }, [slide, warm, mounted])

  // keep every loaded image in memory so it shows instantly next time
  useEffect(() => {
    mounted.forEach((i) => {
      const m = SLIDES[i]?.media
      if (m && !VIDEO_RE.test(m) && !imagePool.has(m)) {
        const im = new Image()
        im.src = m
        imagePool.set(m, im)
      }
    })
  }, [mounted])

  // after React has swapped the content, slide the new slide in
  useEffect(() => {
    const d = incoming.current
    if (!d) return
    incoming.current = 0
    const els = animated()
    els.forEach((el) => el.getAnimations().forEach((a) => a.cancel()))
    Promise.all(
      els.map(
        (el) =>
          el.animate(
            [
              { opacity: 0, transform: `translateX(${d * SHIFT}px)` },
              { opacity: 1, transform: 'translateX(0)' },
            ],
            { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
          ).finished,
      ),
    )
      .catch(() => {})
      .finally(() => {
        busy.current = false
      })
  }, [slide])

  const onDown = (e: PointerEvent) => {
    swipeX.current = e.clientX
  }
  const onUp = (e: PointerEvent) => {
    if (swipeX.current === null) return
    const dx = e.clientX - swipeX.current
    swipeX.current = null
    if (Math.abs(dx) > 40) goTo(slide + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1)
  }

  const s = SLIDES[slide]

  return (
    <>
      <div
        ref={cardRef}
        className={styles.card}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (swipeX.current = null)}
      >
        {SLIDES.map((sl, i) => {
          const on = i === slide
          const cls = `${styles.media} ${on ? '' : styles.hidden}`
          if (!sl.media) {
            return <div key={sl.title} className={cls} style={{ backgroundColor: sl.placeholder }} />
          }
          if (!mounted.includes(i)) return null // not yet: the slide that is showing gets the whole connection
          if (VIDEO_RE.test(sl.media)) {
            return (
              <PooledVideo key={sl.title} src={sl.media} className={cls} playing={on} onReady={() => setWarm(true)} />
            )
          }
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={sl.title}
              className={cls}
              src={sl.media}
              alt=""
              draggable={false}
              decoding="async"
              onLoad={() => setWarm(true)}
            />
          )
        })}
      </div>

      <button className={styles.prev} aria-label="Previous slide" onClick={() => goTo(slide - 1, -1)}>
        <svg viewBox="0 0 13 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="11 2 2 11 11 20" />
        </svg>
      </button>

      <button className={styles.next} aria-label="Next slide" onClick={() => goTo(slide + 1, 1)}>
        <svg viewBox="0 0 13 22" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="2 2 11 11 2 20" />
        </svg>
      </button>

      <div className={styles.dots}>
        {SLIDES.map((sl, i) => (
          <button
            key={sl.title}
            className={`${styles.dot} ${i === slide ? styles.on : ''}`}
            aria-label={`Slide ${i + 1}`}
            onClick={() => goTo(i)}
          />
        ))}
      </div>

      <Sheet innerRef={sheetRef}>
          <Section title={s.title} first>
            <SheetList {...s.list} />
          </Section>
          <Section title="Pricing">
            <Text>{s.pricing}</Text>
          </Section>
          <Section title="Toolkit">
            <Text>{s.toolkit}</Text>
            {s.tools && <SheetList {...s.tools} tools />}
          </Section>
          <Section title="Timeline">
            <Text>{s.timeline}</Text>
          </Section>
      </Sheet>
    </>
  )
}