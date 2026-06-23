import { Metadata } from 'next'
import EventListPage from '@/components/EventListPage'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: 'AI 项目案例 - AIBuilderRadar',
  description: '优秀获奖项目、值得学习的 AI 产品、赛题拆解。从真实案例中学习 AI 创业方法论。',
}

export default function CasesPage() {
  const events = getEvents({ category: 'case_study' })

  return (
    <EventListPage
      category="case_study"
      events={events}
      title="AI 项目案例"
      subtitle="优秀获奖项目、值得学习的 AI 产品、赛题拆解。从真实成功案例中学习如何做 AI 产品。"
    />
  )
}
