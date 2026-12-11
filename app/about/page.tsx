import type { Metadata } from 'next'
import Page from '@/components/Page'
import ExternalLink from '@/components/ExternalLink'
import { LINKS } from '@/lib/links'
import styles from './about.module.css'

export const metadata: Metadata = { title: 'about' }

export default function AboutPage() {
  return (
    <Page sheetTop={746}>
      <article className={styles.text}>
        <h1>About My Work</h1>

        <p>
          I currently provide design services for individuals,
          <br />
          small-scale events, and businesses. As I continue to
          <br />
          grow as a designer and developer, I take on projects
          <br />
          that allow me to build my portfolio, improve my skills,
          <br />
          and explore different creative styles.
        </p>

        <p>
          If you like to view more of my works, you may visit
          <br />
          the links below:
        </p>

        <div className={styles.link}>
          <ExternalLink href={LINKS.savee}>Savee</ExternalLink>
        </div>
        <div className={styles.link}>
          <ExternalLink href={LINKS.behance}>Behance.net</ExternalLink>
        </div>
        <div className={styles.link}>
          <ExternalLink href={LINKS.instagram}>Instagram</ExternalLink>
        </div>

        <p>
          For commissions and inquiries, you may contact me
          <br />
          at any of my socials or:
        </p>

        <div className={styles.link}>
          <ExternalLink href={LINKS.email} gap={12}>
            aenstudio.co@gmail.com
          </ExternalLink>
        </div>
        <div className={styles.link}>
          <ExternalLink href={LINKS.telegram} gap={12}>
            Telegram
          </ExternalLink>
        </div>
      </article>
    </Page>
  )
}
