'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { WORKS } from '@/lib/works-data'
import { WorksScene } from './WorksScene'
import styles from './WorksView.module.css'

/** true = start loading the works media in the background a moment after the first page loads,
 *  so /works opens instantly. false = start only when someone first opens /works. */
const PRELOAD = false

/**
 * Lives in app/layout.tsx, so it is mounted once and never reloads when you move between pages.
 * It is only shown while the URL is /works.
 */
export default function WorksView() {
  const pathname = usePathname()
  const active = pathname === '/works'
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<WorksScene | null>(null)
  const activeRef = useRef(active)
  const [started, setStarted] = useState(false)
  const [grid, setGrid] = useState(false)

  activeRef.current = active

  // start on the first visit to /works...
  useEffect(() => {
    if (active) setStarted(true)
  }, [active])

  // ...or in the background shortly after the site loads
  useEffect(() => {
    if (!PRELOAD) return
    const t = window.setTimeout(() => setStarted(true), 2500)
    return () => window.clearTimeout(t)
  }, [])

  useEffect(() => {
    if (!started) return
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = new WorksScene(canvas, WORKS)
    scene.setActive(activeRef.current)
    sceneRef.current = scene
    setGrid(false)
    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [started])

  // show / hide without destroying anything
  useEffect(() => {
    sceneRef.current?.setActive(active)
  }, [active, started])

  return (
    <div style={{ display: active ? 'block' : 'none' }}>
      <canvas ref={canvasRef} className={styles.stage} />

      <div className={styles.toolbar}>
        <button
          className={grid ? styles.on : ''}
          aria-label="Grid view"
          aria-pressed={grid}
          onClick={() => setGrid(sceneRef.current?.toggleGrid() ?? false)}
        >
          <svg viewBox="0 0 18 18" fill="currentColor">
            <rect x="1.5" y="1.5" width="6.5" height="6.5" rx="1.6" />
            <rect x="10" y="1.5" width="6.5" height="6.5" rx="1.6" />
            <rect x="1.5" y="10" width="6.5" height="6.5" rx="1.6" />
            <rect x="10" y="10" width="6.5" height="6.5" rx="1.6" />
          </svg>
        </button>

        <button aria-label="Shuffle" onClick={() => sceneRef.current?.shuffle()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 3 21 3 21 8" />
            <line x1="4" y1="20" x2="21" y2="3" />
            <polyline points="21 16 21 21 16 21" />
            <line x1="15" y1="15" x2="21" y2="21" />
            <line x1="4" y1="4" x2="9" y2="9" />
          </svg>
        </button>
      </div>
    </div>
  )
}