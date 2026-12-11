import Page from '@/components/Page'
import ChatButton from '@/components/ChatButton'
import HomeCarousel from '@/components/home/HomeCarousel'

export default function HomePage() {
  return (
    <>
      <Page>
        <HomeCarousel />
      </Page>
      <ChatButton />
    </>
  )
}
