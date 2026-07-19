'use client'

import { useMemo, useState } from 'react'
import EventCard from '@/components/EventCard'
import { useFavorites } from '@/lib/favorites'
import { filterEvents, urgencyOf, type EventFilterState, type SortMode } from '@/lib/filters'
import { cn } from '@/lib/utils'
import { AUDIENCE_LABELS, type Event, type EventAudience, type EventRegion } from '@/types'

interface EventExplorerProps {
  events: Event[]
  /** 收藏页只展示已收藏的活动，不需要再给「只看收藏」开关 */
  favoritesOnly?: boolean
}

const REGION_TABS: { value: EventRegion | 'all'; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'domestic', label: '🇨🇳 国内' },
  { value: 'overseas', label: '🌍 海外' },
]

const AUDIENCE_TABS: (EventAudience | 'all')[] = ['all', 'indie_dev', 'startup', 'student', 'enterprise']

const SORT_TABS: { value: SortMode; label: string }[] = [
  { value: 'deadline', label: '快截止' },
  { value: 'recommended', label: '推荐' },
  { value: 'latest', label: '最新' },
]

const URGENCY_BADGE: Record<string, { label: string; className: string }> = {
  today: { label: '今天截止', className: 'bg-red-500 text-white' },
  urgent: { label: '3天内截止', className: 'bg-orange-500 text-white' },
  soon: { label: '本周截止', className: 'bg-amber-400 text-amber-900' },
}

export default function EventExplorer({ events, favoritesOnly = false }: EventExplorerProps) {
  const { has, toggle } = useFavorites()
  const [showFavorites, setShowFavorites] = useState(false)
  const [filters, setFilters] = useState<Pick<EventFilterState, 'region' | 'audience' | 'onlineOnly' | 'query' | 'sort'>>({
    region: 'all',
    audience: 'all',
    onlineOnly: false,
    query: '',
    sort: 'deadline',
  })

  const visible = useMemo(() => {
    const filtered = filterEvents(events, filters)
    if (favoritesOnly || !showFavorites) return filtered
    return filtered.filter((event) => has(event.slug))
  }, [events, filters, showFavorites, favoritesOnly, has])

  const update = <K extends keyof typeof filters>(key: K, value: (typeof filters)[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }))

  return (
    <div>
      {/* 搜索 + 排序 */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input
            type="search"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            placeholder="搜索活动名称、主办方、标签…"
            aria-label="搜索活动"
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-violet-400 focus:ring-1 focus:ring-violet-200"
          />
        </div>
        <div className="flex items-center gap-1 bg-gray-50 rounded-lg p-1">
          {SORT_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => update('sort', tab.value)}
              className={cn(
                'px-3 py-1.5 text-xs rounded-md transition-colors',
                filters.sort === tab.value
                  ? 'bg-white text-violet-600 shadow-sm font-medium'
                  : 'text-gray-500 hover:text-gray-700'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 两级筛选：地区 + 人群，另加线上/收藏开关 */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {REGION_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => update('region', tab.value)}
            className={cn(
              'px-3 py-1.5 text-xs rounded-full border transition-colors',
              filters.region === tab.value
                ? 'border-violet-300 bg-violet-50 text-violet-700 font-medium'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            )}
          >
            {tab.label}
          </button>
        ))}

        <span className="w-px h-4 bg-gray-200 mx-1" aria-hidden />

        {AUDIENCE_TABS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => update('audience', value)}
            className={cn(
              'px-3 py-1.5 text-xs rounded-full border transition-colors',
              filters.audience === value
                ? 'border-violet-300 bg-violet-50 text-violet-700 font-medium'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            )}
          >
            {value === 'all' ? '不限人群' : AUDIENCE_LABELS[value]}
          </button>
        ))}

        <span className="w-px h-4 bg-gray-200 mx-1" aria-hidden />

        <button
          type="button"
          onClick={() => update('onlineOnly', !filters.onlineOnly)}
          aria-pressed={filters.onlineOnly}
          className={cn(
            'px-3 py-1.5 text-xs rounded-full border transition-colors',
            filters.onlineOnly
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 font-medium'
              : 'border-gray-200 text-gray-500 hover:border-gray-300'
          )}
        >
          只看线上
        </button>

        {!favoritesOnly && (
          <button
            type="button"
            onClick={() => setShowFavorites((v) => !v)}
            aria-pressed={showFavorites}
            className={cn(
              'px-3 py-1.5 text-xs rounded-full border transition-colors',
              showFavorites
                ? 'border-amber-300 bg-amber-50 text-amber-700 font-medium'
                : 'border-gray-200 text-gray-500 hover:border-gray-300'
            )}
          >
            ★ 我的收藏
          </button>
        )}
      </div>

      {/* 结果计数 */}
      <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
        <div className="text-sm text-gray-500">
          共 <span className="font-semibold text-gray-900">{visible.length}</span> 个活动
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="w-2 h-2 bg-green-400 rounded-full" />
          持续更新中
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-16">
          {visible.map((event) => {
            const urgency = URGENCY_BADGE[urgencyOf(event)]
            const favorited = has(event.slug)
            return (
              <div key={event.id} className="relative">
                <EventCard event={event} />
                {urgency && (
                  <span
                    className={cn(
                      'absolute top-3 right-12 text-xs px-2 py-1 rounded-full font-medium pointer-events-none',
                      urgency.className
                    )}
                  >
                    {urgency.label}
                  </span>
                )}
                {/* 收藏按钮浮在卡片上而不是嵌进卡片内部：
                    EventCard 整体是一个 <Link>，嵌套按钮会破坏链接语义 */}
                <button
                  type="button"
                  onClick={() => toggle(event.slug)}
                  aria-label={favorited ? `取消收藏 ${event.title}` : `收藏 ${event.title}`}
                  aria-pressed={favorited}
                  className={cn(
                    'absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center text-sm transition-colors',
                    favorited
                      ? 'bg-amber-100 text-amber-500'
                      : 'bg-white/80 text-gray-300 hover:text-amber-400 hover:bg-amber-50'
                  )}
                >
                  {favorited ? '★' : '☆'}
                </button>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-20 text-gray-400">
          <div className="text-5xl mb-4">📭</div>
          <p className="text-lg">
            {showFavorites || favoritesOnly ? '还没有收藏的活动' : '没有符合条件的活动'}
          </p>
          <p className="text-sm mt-2">
            {showFavorites || favoritesOnly
              ? '在活动卡片右上角点 ☆ 就能收藏'
              : '试试放宽筛选条件，或订阅周报获取新活动通知'}
          </p>
        </div>
      )}
    </div>
  )
}
