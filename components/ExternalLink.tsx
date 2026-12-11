import type { ReactNode } from 'react'
import styles from './ExternalLink.module.css'

type Props = {
  href: string
  children: ReactNode
  /** space between the arrow and the text, in mockup px */
  gap?: number
  underline?: boolean
  /** show the ↗ icon */
  arrow?: boolean
}

/** "↗ Label" link used on About and in the chat popup. */
export default function ExternalLink({ href, children, gap = 4, underline = true, arrow = true }: Props) {
  const mail = href.startsWith('mailto:')
  return (
    <a
      href={href}
      className={styles.link}
      style={{ gap: `calc(${gap} * var(--u))` }}
      {...(mail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
    >
      {arrow && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 13L13 3M5 3h8v8" />
        </svg>
      )}
      <span className={underline ? styles.underline : undefined}>{children}</span>
    </a>
  )
}