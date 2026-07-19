import { getEvents } from '@/lib/data'
import { filterEvents, type SortMode } from '@/lib/filters'
import { absoluteUrl } from '@/lib/site'
import type { EventAudience, EventCategory, EventRegion } from '@/types'

/**
 * 公开只读接口 —— 三轨分发的第三轨（网站 / RSS / API）。
 * 让 Agent 和第三方能直接查「最近值得参加的 AI 活动」，而不必解析 HTML。
 */

export const revalidate = 3600

const CATEGORIES: EventCategory[] = [
  'hackathon',
  'startup_competition',
  'conference',
  'opportunity',
  'case_study',
]
const REGIONS: EventRegion[] = ['domestic', 'overseas', 'global']
const AUDIENCES: EventAudience[] = ['student', 'indie_dev', 'startup', 'enterprise', 'all']
const SORTS: SortMode[] = ['deadline', 'recommended', 'latest']

/** 只接受白名单内的取值，非法参数一律回落到默认值而不是报错 */
function pick<T extends string>(value: string | null, allowed: T[]): T | undefined {
  return value && (allowed as string[]).includes(value) ? (value as T) : undefined
}

export function GET(request: Request) {
  const params = new URL(request.url).searchParams

  const category = pick(params.get('category'), CATEGORIES)
  const take = Math.min(Math.max(Number(params.get('take')) || 50, 1), 200)

  const events = filterEvents(getEvents({ category, limit: 1000 }), {
    region: pick(params.get('region'), REGIONS) ?? 'all',
    audience: pick(params.get('audience'), AUDIENCES) ?? 'all',
    onlineOnly: params.get('online') === 'true',
    hideEnded: params.get('include_ended') !== 'true',
    query: params.get('q') ?? '',
    sort: pick(params.get('sort'), SORTS) ?? 'deadline',
  }).slice(0, take)

  return Response.json(
    {
      total: events.length,
      items: events.map((event) => ({
        title: event.title,
        permalink: absoluteUrl(`/events/${event.slug}`),
        category: event.category,
        region: event.region,
        audience: event.audience,
        organizer: event.organizer,
        summary: event.description,
        location: event.location,
        is_online: event.is_online,
        start_date: event.start_date,
        end_date: event.end_date,
        registration_deadline: event.registration_deadline,
        registration_url: event.registration_url,
        prize: event.prize,
        tags: event.tags,
        recommendation_score: event.recommendation_score,
        editor_note: event.editor_note,
        status: event.status,
      })),
    },
    {
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
        // 供 Agent / 第三方前端跨域直接调用
        'Access-Control-Allow-Origin': '*',
      },
    }
  )
}
