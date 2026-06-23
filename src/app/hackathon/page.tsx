import { Metadata } from 'next'
import EventListPage from '@/components/EventListPage'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI 黑客松 - AIBuilderRadar',
  description: '追踪国内外最新 AI Hackathon、Agent 比赛、开发者挑战赛，帮你找到值得参加的 AI 黑客松。',
}

export default function HackathonPage() {
  const events = getEvents({ category: 'hackathon' })

  return (
    <EventListPage
      category="hackathon"
      events={events}
      title="AI 黑客松"
      subtitle="国内外 AI Hackathon、Agent 比赛、开发者挑战赛。从新手到高手，总有适合你的比赛。"
    />
  )
}
