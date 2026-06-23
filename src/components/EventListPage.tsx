import EventCard from '@/components/EventCard'
import SubscribeBanner from '@/components/SubscribeBanner'
import { Event, EventCategory, CATEGORIES } from '@/types'

interface EventListPageProps {
  category: EventCategory
  events: Event[]
  title: string
  subtitle: string
  emptyMessage?: string
}

const regionTabs = [
  { value: 'all', label: '全部' },
  { value: 'domestic', label: '🇨🇳 国内' },
  { value: 'overseas', label: '🌍 海外' },
]

export default function EventListPage({ category, events, title, subtitle }: EventListPageProps) {
  const cat = CATEGORIES.find((c) => c.id === category)

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* Page Header */}
      <div className="text-center mb-10">
        <div className="text-5xl mb-4">{cat?.icon}</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">{title}</h1>
        <p className="text-gray-500 max-w-xl mx-auto">{subtitle}</p>
      </div>

      {/* Stats Bar */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
        <div className="text-sm text-gray-500">
          共 <span className="font-semibold text-gray-900">{events.length}</span> 个活动
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="w-2 h-2 bg-green-400 rounded-full"></span>
          持续更新中
        </div>
      </div>

      {/* Events Grid */}
      {events.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">📭</div>
          <p className="text-lg">暂无活动，即将更新</p>
          <p className="text-sm mt-2">订阅周报，第一时间获取新活动通知</p>
        </div>
      )}

      <SubscribeBanner />
    </main>
  )
}
