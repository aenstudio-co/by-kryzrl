export type Work = {
  title: string
  /** e.g. '/works/01.webp' (file in /public/works). null = random-color placeholder card. */
  src: string | null
  /** width / height, only used by placeholders. Real images use their own ratio. */
  aspect?: number
}

export const WORKS: Work[] = [
  { title: 'Lorem ipsum', src: '/works/1.webp' },
  { title: 'Dolor sit amet', src: '/works/2.png' },
  { title: 'Consectetur', src: '/works/3.webp' },
  { title: 'Adipiscing elit', src: '/works/4.webp' },
  { title: 'Sed do eiusmod', src: '/works/5.webp' },
  { title: 'Tempor incididunt', src: '/works/6.webp' },
  { title: 'Ut labore', src: '/works/7.webp' },
  { title: 'Magna aliqua', src: '/works/8.webp' },
  { title: 'Enim ad minim', src: '/works/test-3.png' },
  { title: 'Veniam quis', src: '/works/test-4.png' },
  { title: 'Nostrud', src: '/works/test-5.webp' },
  { title: 'Exercitation', src: '/works/test-6.png' },
  { title: 'Ullamco laboris', src: '/works/test-7.' },
  { title: 'Nisi ut aliquip', src: '/works/test-8.png' },
  { title: 'Commodo', src: '/works/test-9.png' },
  { title: 'Duis aute', src: '/works/test-10.png' },
  { title: 'Irure dolor', src: '/works/test-11.png' },
  { title: 'Reprehenderit', src: '/works/test-12.png' },
  { title: 'Voluptate velit', src: '/works/test-13-02.png' },
  { title: 'Esse cillum', src: '/works/test-14-03.png' },
  { title: 'Esse cillum', src: '/works/render-2.png' },
]
