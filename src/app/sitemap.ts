import type { MetadataRoute } from 'next'
import { getEvents } from '@/lib/data'
import { absoluteUrl } from '@/lib/site'

/** 栏目页：优先级高于详情页，是搜索流量的主要落地页 */
const SECTIONS = [
  { path: '/', priority: 1 },
  { path: '/hackathon', priority: 0.9 },
  { path: '/startup', priority: 0.9 },
  { path: '/calendar', priority: 0.8 },
  { path: '/opportunity', priority: 0.8 },
  { path: '/cases', priority: 0.7 },
  { path: '/submit', priority: 0.5 },
  { path: '/subscribe', priority: 0.5 },
]

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()

  const sections = SECTIONS.map(({ path, priority }) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: 'daily' as const,
    priority,
  }))

  // 已结束的活动仍保留在 sitemap 里：它们是长尾搜索词的落地页，
  // 只是把更新频率和权重调低。
  const events = getEvents({ limit: 5000 }).map((event) => ({
    url: absoluteUrl(`/events/${event.slug}`),
    lastModified: new Date(event.updated_at),
    changeFrequency: event.status === 'ended' ? ('yearly' as const) : ('weekly' as const),
    priority: event.status === 'ended' ? 0.3 : 0.6,
  }))

  return [...sections, ...events]
}
