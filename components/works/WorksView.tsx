'use client'

import { useEffect, useRef, useState } from 'react'
import { WORKS } from '@/lib/works-data'
import { WorksScene } from './WorksScene'
import styles from './WorksView.module.css'

export default function WorksView() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<WorksScene | null>(null)
  const [grid, setGrid] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = new WorksScene(canvas, WORKS)
    sceneRef.current = scene
    setGrid(false)
    return () => {
      scene.dispose()
      sceneRef.current = null
    }
  }, [])

  return (
    <>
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
    </>
  )
}