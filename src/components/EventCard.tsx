'use client'

import Link from 'next/link'
import { Event, AUDIENCE_LABELS, CATEGORIES } from '@/types'
import { cn, formatDate, timeUntil, isExpiringSoon, isExpired, isNew, getScoreStars } from '@/lib/utils'

interface EventCardProps {
  event: Event
  variant?: 'default' | 'compact' | 'featured'
}

const categoryColorMap: Record<string, string> = {
  hackathon: 'bg-violet-100 text-violet-700 border-violet-200',
  startup_competition: 'bg-blue-100 text-blue-700 border-blue-200',
  conference: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  opportunity: 'bg-amber-100 text-amber-700 border-amber-200',
  case_study: 'bg-rose-100 text-rose-700 border-rose-200',
}

const difficultyMap: Record<string, string> = {
  beginner: '新手友好',
  intermediate: '有经验',
  advanced: '高门槛',
}

export default function EventCard({ event, variant = 'default' }: EventCardProps) {
  const category = CATEGORIES.find((c) => c.id === event.category)
  const expiringSoon = isExpiringSoon(event.registration_deadline)
  const expired = isExpired(event.registration_deadline)
  const newEvent = isNew(event.created_at)

  if (variant === 'compact') {
    return (
      <Link href={`/events/${event.slug}`} className="block group">
        <div className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
          <span className="text-2xl flex-shrink-0">{category?.icon}</span>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {newEvent && (
                <span className="text-xs bg-red-500 text-white px-1.5 py-0.5 rounded font-medium">NEW</span>
              )}
              {expiringSoon && !expired && (
                <span className="text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded font-medium animate-pulse">
                  即将截止
                </span>
              )}
            </div>
            <p className="text-sm font-medium text-gray-900 group-hover:text-violet-600 transition-colors line-clamp-1">
              {event.title}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">
              {expired ? '已截止' : `截止 ${formatDate(event.registration_deadline)}`} · {event.organizer}
            </p>
          </div>
          <div className="text-xs text-amber-500 flex-shrink-0">{getScoreStars(event.recommendation_score)}</div>
        </div>
      </Link>
    )
  }

  return (
    <Link href={`/events/${event.slug}`} className="block group h-full">
      <div
        className={cn(
          'h-full border border-gray-100 rounded-xl p-5 hover:border-violet-200 hover:shadow-md transition-all bg-white',
          variant === 'featured' && 'border-violet-200 shadow-sm'
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                'text-xs px-2 py-1 rounded-full border font-medium',
                categoryColorMap[event.category]
              )}
            >
              {category?.icon} {category?.label}
            </span>
            {event.is_online && (
              <span className="text-xs px-2 py-1 rounded-full bg-gray-100 text-gray-600">线上</span>
            )}
            {newEvent && (
              <span className="text-xs bg-red-500 text-white px-2 py-1 rounded-full font-medium">NEW</span>
            )}
          </div>
          {variant === 'featured' && (
            <span className="text-xs bg-violet-600 text-white px-2 py-1 rounded-full flex-shrink-0">推荐</span>
          )}
        </div>

        {/* Title */}
        <h3 className="font-semibold text-gray-900 group-hover:text-violet-600 transition-colors mb-2 line-clamp-2">
          {event.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-500 line-clamp-2 mb-4">{event.description}</p>

        {/* Meta Info */}
        <div className="space-y-1.5 mb-4">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>🏢</span>
            <span>{event.organizer}</span>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <span>📍</span>
            <span>{event.location}</span>
          </div>
          {event.prize && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span>🎁</span>
              <span className="line-clamp-1">{event.prize}</span>
            </div>
          )}
        </div>

        {/* Audience Tags */}
        <div className="flex flex-wrap gap-1 mb-4">
          {event.audience.map((a) => (
            <span key={a} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
              {AUDIENCE_LABELS[a]}
            </span>
          ))}
          {event.difficulty && (
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
              {difficultyMap[event.difficulty]}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-50">
          <div className={cn('text-xs font-medium', expiringSoon ? 'text-orange-600' : expired ? 'text-gray-400' : 'text-gray-500')}>
            {expired ? '报名已截止' : expiringSoon ? `⚡ ${timeUntil(event.registration_deadline)}截止` : `截止 ${formatDate(event.registration_deadline)}`}
          </div>
          <div className="text-sm text-amber-500">{getScoreStars(event.recommendation_score)}</div>
        </div>
      </div>
    </Link>
  )
}
