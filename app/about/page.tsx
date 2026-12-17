import { Fragment } from 'react'
import type { Metadata } from 'next'
import Page from '@/components/Page'
import ExternalLink from '@/components/ExternalLink'
import { LINKS } from '@/lib/links'
import styles from './about.module.css'

export const metadata: Metadata = { title: 'about' }

const lines = (a: string[]) =>
  a.map((l, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {l}
    </Fragment>
  ))

/** m = line breaks on mobile, d = line breaks on desktop (both copied from the mockups) */
function Para({ m, d }: { m: string[]; d: string[] }) {
  return (
    <p>
      <span className={styles.mob}>{lines(m)}</span>
      <span className={styles.desk}>{lines(d)}</span>
    </p>
  )
}

export default function AboutPage() {
  return (
    <Page sheetTop={664} desktopTop={311}>
      <article className={styles.text}>
        <h1>About My Work</h1>

        <Para
          m={[
            "Hello! I'm Kris, a multidisciplinary artist and",
            'developer dedicated to the architecture of everyday',
            'life. By dissolving the boundaries between the',
            'physical and the digital, I craft everything from the',
            'objects you touch to the interfaces you navigate.',
          ]}
          d={[
            "Hello! I'm Kris, a multidisciplinary artist and developer dedicated to the",
            'architecture of everyday life. By dissolving the boundaries between the',
            'physical and the digital, I craft everything from the objects you touch to',
            'the interfaces you navigate.',
          ]}
        />

        <Para
          m={[
            'I currently provide design services for individuals,',
            'small-scale events, and businesses. As I continue to',
            'grow as a designer and developer, I take on projects',
            'that allow me to build my portfolio, improve my skills,',
            'and explore different creative styles.',
          ]}
          d={[
            'I currently provide design services for individuals, small-scale events, and',
            'businesses. As I continue to grow as a designer and developer, I take on',
            'projects that allow me to build my portfolio, improve my skills, and explore',
            'different creative styles.',
          ]}
        />

        <Para
          m={['If you like to view more of my works, you may visit', 'the links below:']}
          d={['If you like to view more of my works, you may visit the links below:']}
        />

        <div className={styles.link}>
          <ExternalLink href={LINKS.savee}>Savee</ExternalLink>
        </div>
        <div className={styles.link}>
          <ExternalLink href={LINKS.behance}>Behance.net</ExternalLink>
        </div>
        <div className={styles.link}>
          <ExternalLink href={LINKS.pinterest}>Pinterest</ExternalLink>
        </div>

        <Para
          m={['For commissions and inquiries, you may contact me', 'at any of my socials or:']}
          d={['For commissions and inquiries, you may contact me at any of my socials', 'or:']}
        />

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
        <div className={styles.link}>
          <ExternalLink href={LINKS.instagram} gap={12}>
            Instagram
          </ExternalLink>
        </div>
      </article>
    </Page>
  )
}