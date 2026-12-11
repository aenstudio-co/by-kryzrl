'use client'

import { useEffect, useRef, useState } from 'react'
import ExternalLink from './ExternalLink'
import { LINKS } from '@/lib/links'
import styles from './ChatButton.module.css'

/** Floating chat bubble (bottom right). Tap to open a small menu: Email / Telegram. */
export default function ChatButton() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={styles.wrap}>
      <div className={`${styles.menu} ${open ? styles.show : ''}`} aria-hidden={!open}>
        <ExternalLink href={LINKS.email} underline={false} arrow={false}>
          Email
        </ExternalLink>
        <ExternalLink href={LINKS.telegram} underline={false} arrow={false}>
          Telegram
        </ExternalLink>
      </div>

      <button className={styles.chat} aria-label="Contact" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24">
          <path
            d="M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-5 4v-4H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"
            fill="currentColor"
          />
          <circle cx="8" cy="10" r="1.25" fill="#fff" />
          <circle cx="12" cy="10" r="1.25" fill="#fff" />
          <circle cx="16" cy="10" r="1.25" fill="#fff" />
        </svg>
      </button>
    </div>
  )
}