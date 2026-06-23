import { Metadata } from 'next'
import EventListPage from '@/components/EventListPage'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI 机会库 - AIBuilderRadar',
  description: '奖金、导师、投资人、资源——精选对 AI Builder 有价值的机会与资源库。',
}

export default function OpportunityPage() {
  const events = getEvents({ category: 'opportunity' })

  return (
    <EventListPage
      category="opportunity"
      events={events}
      title="AI 机会库"
      subtitle="奖金资源、导师资源、投资人对接、加速器项目。精选对 AI 创业者最有价值的资源机会。"
    />
  )
}
