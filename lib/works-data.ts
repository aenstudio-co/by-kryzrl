export type Work = {
  title: string
  /** e.g. '/works/01.webp' or '/works/clip.mp4' (files in /public/works). Videos play muted and loop.
   *  null = random-color placeholder card. */
  src: string | null
  /** optional small preview shown first. Default: '/works/thumbs/<same name>.webp' */
  thumb?: string
  /** width / height, only used by placeholders. Real images use their own ratio. */
  aspect?: number
}

export const WORKS: Work[] = [
  { title: 'Lorem ipsum', src: '/works/1.webp' },
  { title: 'Dolor sit amet', src: '/works/2.png' },
  { title: 'Consectetur', src: '/works/3.mp4' },
  { title: 'Adipiscing elit', src: '/works/4.webp' },
  { title: 'Sed do eiusmod', src: '/works/5.webp' },
  { title: 'Tempor incididunt', src: '/works/6.webp' },
  { title: 'Ut labore', src: '/works/7.webp' },
  { title: 'Magna aliqua', src: '/works/8.webp' },
  { title: 'Enim ad minim', src: '/works/9.png' },
  { title: 'Veniam quis', src: '/works/10.mp4' },
  { title: 'Nostrud', src: '/works/11.png' },
  { title: 'Exercitation', src: '/works/13.webp' },
  { title: 'Ullamco laboris', src: '/works/14.mp4' },
  { title: 'Nisi ut aliquip', src: '/works/15.webp' },
  { title: 'Commodo', src: '/works/12.png' },
  { title: 'Duis aute', src: '/works/16.mp4' },
  { title: 'Irure dolor', src: '/works/17.webp' },
  { title: 'Reprehenderit', src: '/works/18.mp4' },
  { title: 'Voluptate velit', src: '/works/19.png' },
  { title: 'Esse cillum', src: '/works/20.mp4' },
  { title: 'Esse cillum', src: '/works/21.webp' },
  { title: 'Esse cillum', src: '/works/22.png' },
  { title: 'Esse cillum', src: '/works/23.webp' },
  { title: 'Esse cillum', src: '/works/24.mp4' }
]
