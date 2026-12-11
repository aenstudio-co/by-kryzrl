import type { ReactNode } from 'react'
import styles from './Page.module.css'

type Props = {
  children: ReactNode
  /** where the rounded sheet starts, in mockup px (home is 1233) */
  sheetTop?: number
}

/** Scrolling page + centered mobile-width frame. Home and About both use it. */
export default function Page({ children, sheetTop = 1233 }: Props) {
  return (
    <main className={styles.page}>
      <div className={styles.frame} style={{ paddingTop: `calc(${sheetTop} * var(--u))` }}>
        {children}
      </div>
    </main>
  )
}
