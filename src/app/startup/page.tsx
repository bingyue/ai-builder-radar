import { Metadata } from 'next'
import EventListPage from '@/components/EventListPage'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI 创业比赛 - AIBuilderRadar',
  description: '追踪 AI 创业大赛、Demo Day、创新奖项、加速器招募，帮 AI 创业者找到展示和融资机会。',
}

export default function StartupPage() {
  const events = getEvents({ category: 'startup_competition' })

  return (
    <EventListPage
      category="startup_competition"
      events={events}
      title="AI 创业比赛"
      subtitle="创业大赛、Demo Day、创新奖项、加速器招募。适合有 MVP 的 AI 创业团队找到投资人和产业资源。"
    />
  )
}
