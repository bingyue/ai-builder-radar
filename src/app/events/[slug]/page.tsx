import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getEventBySlug, getEvents, SEED_EVENTS } from '@/lib/data'
import { CATEGORIES, AUDIENCE_LABELS } from '@/types'
import { formatFullDate, timeUntil, isExpired, getScoreStars } from '@/lib/utils'
import EventCard from '@/components/EventCard'
import SubscribeBanner from '@/components/SubscribeBanner'
import { absoluteUrl, SITE } from '@/lib/site'
import { breadcrumbJsonLd, eventJsonLd } from '@/lib/structured-data'

export async function generateStaticParams() {
  return SEED_EVENTS.map((event) => ({ slug: event.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const event = getEventBySlug(slug)
  if (!event) return { title: '活动未找到' }

  const canonical = absoluteUrl(`/events/${event.slug}`)
  return {
    title: `${event.title} - AIBuilderRadar`,
    description: event.description,
    alternates: { canonical },
    openGraph: {
      type: 'article' as const,
      title: event.title,
      description: event.description,
      url: canonical,
      siteName: SITE.name,
      locale: SITE.locale,
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: event.title,
      description: event.description,
    },
  }
}

const difficultyMap: Record<string, { label: string; color: string }> = {
  beginner: { label: '新手友好', color: 'text-green-600 bg-green-50' },
  intermediate: { label: '有一定经验', color: 'text-blue-600 bg-blue-50' },
  advanced: { label: '高门槛', color: 'text-red-600 bg-red-50' },
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const event = getEventBySlug(slug)
  if (!event) notFound()

  const category = CATEGORIES.find((c) => c.id === event.category)
  const expired = isExpired(event.registration_deadline)
  const relatedEvents = getEvents({ category: event.category, limit: 3 }).filter((e) => e.id !== event.id)

  const jsonLd = [
    eventJsonLd(event),
    breadcrumbJsonLd([
      { name: '首页', path: '/' },
      { name: category?.label ?? '活动', path: `/${event.category}` },
      { name: event.title, path: `/events/${event.slug}` },
    ]),
  ]

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      {/* schema.org 结构化数据：让活动在搜索结果里显示为带日期地点的富媒体卡片 */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link href="/" className="hover:text-gray-700">首页</Link>
            <span>/</span>
            <Link href={`/${event.category === 'hackathon' ? 'hackathon' : event.category === 'startup_competition' ? 'startup' : event.category === 'conference' ? 'calendar' : event.category === 'opportunity' ? 'opportunity' : 'cases'}`} className="hover:text-gray-700">
              {category?.label}
            </Link>
            <span>/</span>
            <span className="text-gray-900 line-clamp-1">{event.title}</span>
          </nav>

          {/* Header */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="text-2xl">{category?.icon}</span>
              <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
                {category?.label}
              </span>
              {event.is_online && (
                <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">线上</span>
              )}
              {event.region === 'overseas' && (
                <span className="text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-full">海外活动</span>
              )}
              {event.featured && (
                <span className="text-sm text-violet-600 bg-violet-50 px-3 py-1 rounded-full font-medium">
                  ⭐ 编辑推荐
                </span>
              )}
              {event.difficulty && (
                <span className={`text-sm px-3 py-1 rounded-full ${difficultyMap[event.difficulty].color}`}>
                  {difficultyMap[event.difficulty].label}
                </span>
              )}
            </div>

            <h1 className="text-3xl font-bold text-gray-900 mb-4">{event.title}</h1>
            <p className="text-gray-600 text-lg leading-relaxed">{event.description}</p>
          </div>

          {/* Editor Note - 越哥点评 */}
          {event.editor_note && (
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-6">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">💡</span>
                <h3 className="font-bold text-violet-800">越哥点评</h3>
                <div className="text-amber-500 text-sm">{getScoreStars(event.recommendation_score)}</div>
              </div>
              <p className="text-violet-800 leading-relaxed text-sm">{event.editor_note}</p>
            </div>
          )}

          {/* Content */}
          {event.content && (
            <div className="prose prose-gray max-w-none">
              <h2 className="text-xl font-bold text-gray-900 mb-4">活动详情</h2>
              <div className="text-gray-600 leading-relaxed whitespace-pre-line text-sm space-y-3">
                {event.content.split('\n').map((line, i) => {
                  if (line.startsWith('## ')) {
                    return <h3 key={i} className="text-base font-bold text-gray-900 mt-4">{line.replace('## ', '')}</h3>
                  }
                  if (line.startsWith('- ')) {
                    return <li key={i} className="list-disc list-inside text-gray-600">{line.replace('- ', '')}</li>
                  }
                  if (line.match(/^\d+\./)) {
                    return <li key={i} className="list-decimal list-inside text-gray-600">{line.replace(/^\d+\./, '').trim()}</li>
                  }
                  return line ? <p key={i}>{line}</p> : null
                })}
              </div>
            </div>
          )}

          {/* Tags */}
          <div>
            <h3 className="text-sm font-medium text-gray-500 mb-2">相关标签</h3>
            <div className="flex flex-wrap gap-2">
              {event.tags.map((tag) => (
                <span key={tag} className="text-sm bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Related Events */}
          {relatedEvents.length > 0 && (
            <div>
              <h2 className="text-xl font-bold text-gray-900 mb-4">相关活动</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedEvents.slice(0, 2).map((e) => (
                  <EventCard key={e.id} event={e} />
                ))}
              </div>
            </div>
          )}

          <SubscribeBanner />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Registration CTA */}
          <div className="bg-white border-2 border-violet-200 rounded-xl p-6 sticky top-24">
            <div className="text-center mb-4">
              <div className="text-3xl mb-1">{expired ? '⏰' : '🎯'}</div>
              <div className={`text-sm font-medium ${expired ? 'text-red-500' : 'text-green-600'}`}>
                {expired ? '报名已截止' : '报名进行中'}
              </div>
            </div>

            {!expired && (
              <a
                href={event.registration_url}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full bg-violet-600 hover:bg-violet-700 text-white text-center font-bold py-3 px-6 rounded-xl transition-colors mb-4"
              >
                立即报名 →
              </a>
            )}

            {/* Key Info */}
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                <span className="text-gray-400 w-5 flex-shrink-0">📅</span>
                <div>
                  <div className="text-xs text-gray-400 mb-0.5">活动时间</div>
                  <div className="text-gray-700 font-medium">{formatFullDate(event.start_date)}</div>
                  {event.end_date && (
                    <div className="text-gray-500">至 {formatFullDate(event.end_date)}</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                <span className="text-gray-400 w-5 flex-shrink-0">⏰</span>
                <div>
                  <div className="text-xs text-gray-400 mb-0.5">报名截止</div>
                  <div className={`font-medium ${expired ? 'text-red-500' : 'text-gray-700'}`}>
                    {formatFullDate(event.registration_deadline)}
                  </div>
                  {!expired && (
                    <div className="text-orange-500 text-xs">{timeUntil(event.registration_deadline)}</div>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                <span className="text-gray-400 w-5 flex-shrink-0">📍</span>
                <div>
                  <div className="text-xs text-gray-400 mb-0.5">活动地点</div>
                  <div className="text-gray-700 font-medium">{event.location}</div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                <span className="text-gray-400 w-5 flex-shrink-0">🏢</span>
                <div>
                  <div className="text-xs text-gray-400 mb-0.5">主办方</div>
                  <div className="text-gray-700 font-medium">{event.organizer}</div>
                </div>
              </div>

              {event.prize && (
                <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                  <span className="text-gray-400 w-5 flex-shrink-0">🎁</span>
                  <div>
                    <div className="text-xs text-gray-400 mb-0.5">奖励</div>
                    <div className="text-gray-700 font-medium">{event.prize}</div>
                  </div>
                </div>
              )}

              {event.resources && (
                <div className="flex items-start gap-3 py-2 border-b border-gray-50">
                  <span className="text-gray-400 w-5 flex-shrink-0">💎</span>
                  <div>
                    <div className="text-xs text-gray-400 mb-0.5">资源支持</div>
                    <div className="text-gray-700 text-xs leading-relaxed">{event.resources}</div>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 py-2">
                <span className="text-gray-400 w-5 flex-shrink-0">👥</span>
                <div>
                  <div className="text-xs text-gray-400 mb-0.5">适合人群</div>
                  <div className="flex flex-wrap gap-1">
                    {event.audience.map((a) => (
                      <span key={a} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                        {AUDIENCE_LABELS[a]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">推荐指数</span>
                <span className="text-amber-500 font-medium">{getScoreStars(event.recommendation_score)}</span>
              </div>
            </div>
          </div>

          {/* Share */}
          <div className="bg-gray-50 rounded-xl p-4 text-center">
            <p className="text-sm text-gray-500 mb-3">分享给 AI Builder 朋友</p>
            <div className="flex justify-center gap-3">
              <button className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-full hover:bg-green-600 transition-colors">
                微信分享
              </button>
              <button className="text-xs bg-gray-800 text-white px-3 py-1.5 rounded-full hover:bg-gray-900 transition-colors">
                复制链接
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
