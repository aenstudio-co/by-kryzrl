'use client'

import type { CSSProperties } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from './Nav.module.css'

const ITEMS = [
  { href: '/', label: 'home' },
  { href: '/works', label: 'works' },
  { href: '/about', label: 'about' },
]

export default function Nav() {
  const pathname = usePathname()
  const found = ITEMS.findIndex((it) => (it.href === '/' ? pathname === '/' : pathname.startsWith(it.href)))
  const active = Math.max(0, found)

  return (
    <nav className={styles.pill} style={{ '--i': active } as CSSProperties} aria-label="Primary">
      <i className={styles.hl} />
      {ITEMS.map((it, k) => (
        <Link
          key={it.href}
          href={it.href}
          className={`${styles.link} ${k === active ? styles.on : ''}`}
          aria-current={k === active ? 'page' : undefined}
        >
          {it.label}
        </Link>
      ))}
    </nav>
  )
}
