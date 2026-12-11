import type { ReactNode, Ref } from 'react'
import type { ColumnList } from '@/lib/slides'
import styles from './Sheet.module.css'

/** The rounded white sheet that holds the text content. */
export function Sheet({ children, innerRef }: { children: ReactNode; innerRef?: Ref<HTMLDivElement> }) {
  return (
    <section className={styles.sheet}>
      <div ref={innerRef} className={styles.inner}>
        {children}
      </div>
    </section>
  )
}

export function Section({ title, first, children }: { title: string; first?: boolean; children: ReactNode }) {
  return (
    <section className={`${styles.sec} ${first ? styles.first : ''}`}>
      <h3>{title}</h3>
      {children}
    </section>
  )
}

export function Text({ children, wrap }: { children: ReactNode; wrap?: boolean }) {
  return <p className={wrap ? styles.wrap : styles.nowrap}>{children}</p>
}

/** Multi-column list, column offsets come straight from the mockup. */
export function SheetList({ widths, cols, tools }: ColumnList & { tools?: boolean }) {
  const template = widths.map((n) => `calc(${n} * var(--u))`).join(' ') + ' 1fr'
  return (
    <div className={`${styles.list} ${tools ? styles.tools : ''}`} style={{ gridTemplateColumns: template }}>
      {cols.map((col, i) => (
        <div key={i}>
          {col.map((cell, j) =>
            typeof cell === 'string' ? (
              <div key={j} className={styles.row}>
                {cell}
              </div>
            ) : (
              <div key={j} className={`${styles.row} ${styles.faint}`}>
                {cell.faint}
              </div>
            ),
          )}
        </div>
      ))}
    </div>
  )
}