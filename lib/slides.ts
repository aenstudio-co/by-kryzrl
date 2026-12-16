/** A list cell: plain text, or { faint } for the lighter gray note text. */
export type Cell = string | { faint: string }

export type ColumnList = {
  /** distance (in mockup px) from one column's left edge to the next */
  widths: number[]
  cols: Cell[][]
}

export type Slide = {
  title: string
  list: ColumnList
  pricing: string
  toolkit: string
  tools?: ColumnList
  timeline: string
  /** e.g. '/home/design.webp' (file in /public/home). null = placeholder color. */
  media: string | null
  placeholder: string
}

export const SLIDES: Slide[] = [
  {
    title: 'Design',
    list: {
      widths: [337, 221],
      cols: [
        ['Social Media Carousels', 'Publicity Materials', 'Infographics'],
        ['Presentations', 'Posters', 'UI Assets'],
        ['Branding Assets', 'Custom Layout'],
      ],
    },
    pricing: 'Starts at PHP 80 / USD 3',
    toolkit: 'Figma, Illustrator, After Effects, Canva',
    timeline: '1-2 days upon invoice',
    media: '/home/design.mp4',
    placeholder: 'hsl(210, 22%, 84%)',
  },
  {
    title: 'Development',
    list: {
      widths: [341],
      cols: [
        ['UI/UX', 'Wireframing (High-Fidelity)', 'Basic CRUD'],
        [
          'E-commerce & Digital Platforms',
          'Custom Website',
          { faint: '(Portfolios, Event Microsites, Invitations, etc.)' },
        ],
      ],
    },
    pricing: 'Prices may vary base on project complexity.',
    toolkit: 'A selection of tools and technologies I use across design and development:',
    tools: {
      widths: [341],
      cols: [
        ['JS Ecosystem', 'Laravel (PHP)', 'Supabase (BaaS)'],
        ['Github', 'Figma, Framer (UI/UX, Wireframing)', 'Vercel, Cloudflare (Hosting, Deployment)'],
      ],
    },
    timeline: 'Timeline may vary base on project complexity.',
    media: '/home/code.mp4',
    placeholder: 'hsl(28, 28%, 85%)',
  },
  {
    title: 'More',
    list: {
      widths: [322],
      cols: [
        ['Vector Art', 'Editorial Illustrations', 'Product Design'],
        ['Concept Illustrations', '2D/3D Animation', 'Reels & Short-Form Content'],
      ],
    },
    pricing: 'Prices may vary base on project complexity.',
    toolkit: 'Figma, Illustrator, After Effects, Blender (3D), Davinci Resolve',
    timeline: 'Timeline may vary base on project complexity.',
    media: '/home/connect.mp4',
    placeholder: 'hsl(140, 18%, 83%)',
  },
]
