import { getEvents } from '@/lib/data'
import { buildRssFeed } from '@/lib/feed'
import { filterEvents } from '@/lib/filters'

/** 每小时重新生成一次即可，活动信息是周级更新的 */
export const revalidate = 3600

export function GET() {
  // 订阅者要的是「还能报名的活动」，按截止时间紧急度排序
  const events = filterEvents(getEvents({ limit: 200 }), { sort: 'deadline' }).slice(0, 50)

  return new Response(buildRssFeed(events), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
