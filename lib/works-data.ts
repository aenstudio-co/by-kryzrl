export type Work = {
  title: string
  /** e.g. '/works/01.webp' (file in /public/works). null = random-color placeholder card. */
  src: string | null
  /** width / height, only used by placeholders. Real images use their own ratio. */
  aspect?: number
}

export const WORKS: Work[] = [
  { title: 'Lorem ipsum', src: null },
  { title: 'Dolor sit amet', src: null },
  { title: 'Consectetur', src: null },
  { title: 'Adipiscing elit', src: null },
  { title: 'Sed do eiusmod', src: null },
  { title: 'Tempor incididunt', src: null },
  { title: 'Ut labore', src: null },
  { title: 'Magna aliqua', src: null },
  { title: 'Enim ad minim', src: null },
  { title: 'Veniam quis', src: null },
  { title: 'Nostrud', src: null },
  { title: 'Exercitation', src: null },
  { title: 'Ullamco laboris', src: null },
  { title: 'Nisi ut aliquip', src: null },
  { title: 'Commodo', src: null },
  { title: 'Duis aute', src: null },
  { title: 'Irure dolor', src: null },
  { title: 'Reprehenderit', src: null },
  { title: 'Voluptate velit', src: null },
  { title: 'Esse cillum', src: null },
]
