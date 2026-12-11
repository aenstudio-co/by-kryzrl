import type { Metadata } from 'next'
import WorksView from '@/components/works/WorksView'

export const metadata: Metadata = { title: 'works' }

export default function WorksPage() {
  return <WorksView />
}
