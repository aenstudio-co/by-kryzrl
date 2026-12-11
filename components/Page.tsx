import type { CSSProperties, ReactNode } from 'react'
import styles from './Page.module.css'

type Props = {
  children: ReactNode
  /** mobile: where the content starts, in mockup px (home sheet = 1151) */
  sheetTop?: number
  /** desktop: where the content starts, in 1920px-mockup px (home sheet row = 793) */
  desktopTop?: number
}

/** Scrolling page + frame (mobile-width column on phones, full width on desktop). Home and About use it. */
export default function Page({ children, sheetTop = 1151, desktopTop = 793 }: Props) {
  return (
    <main className={styles.page}>
      <div className={styles.frame} style={{ '--top': sheetTop, '--topd': desktopTop } as CSSProperties}>
        {children}
      </div>
    </main>
  )
}