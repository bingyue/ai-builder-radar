import EventExplorer from '@/components/EventExplorer'
import SubscribeBanner from '@/components/SubscribeBanner'
import { Event, EventCategory, CATEGORIES } from '@/types'

interface EventListPageProps {
  category: EventCategory
  events: Event[]
  title: string
  subtitle: string
  emptyMessage?: string
}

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

      <EventExplorer events={events} />

      <SubscribeBanner />
    </main>
  )
}
