import { Metadata } from 'next'
import EventListPage from '@/components/EventListPage'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI 活动日历 - AIBuilderRadar',
  description: '线下沙龙、开发者大会、路演、创投活动，国内外 AI 活动日历一站式追踪。',
}

export default function CalendarPage() {
  const events = getEvents({ category: 'conference' })

  return (
    <EventListPage
      category="conference"
      events={events}
      title="AI 活动日历"
      subtitle="线下沙龙、开发者大会、路演、创投活动。认识同行、展示项目、拓展人脉的好机会。"
    />
  )
}
