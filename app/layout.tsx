import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Inter } from 'next/font/google'
import Nav from '@/components/Nav'
import WorksView from '@/components/works/WorksView'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
})

export const metadata: Metadata = {
  title: { default: 'home', template: '%s' },
  description: 'Design and development commissions.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  userScalable: false,
}
{/* <WorksView /> */}
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        {/* Nav lives in the layout so it stays mounted and its highlight slides between pages */}
        <Nav />
        {children}
        <WorksView />
      </body>
    </html>
  )
}