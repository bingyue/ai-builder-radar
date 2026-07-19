import { fetchText } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

/**
 * MLH（Major League Hacking）赛季活动。
 *
 * 站点是 Inertia.js，整页数据以 JSON 形式内嵌在
 * `<script data-page="app" type="application/json">` 里。
 * 直接解析这份 JSON 比解析 HTML 稳得多——它是页面真正的数据源，
 * 改版时字段名的变化频率远低于 DOM 结构。
 *
 * 注意必须请求 www.mlh.com：mlh.io 会返回 409 并带 x-inertia-location 跳转头。
 */
const PAGE_DATA = /<script[^>]*data-page="app"[^>]*>([\s\S]*?)<\/script>/

export function mlhSeasonUrl(season: number): string {
  return `https://www.mlh.com/seasons/${season}/events`
}

/** MLH 的赛季按学年划分，上半年仍属于上一赛季，年中之后翻到下一赛季 */
export function currentSeason(now: Date): number {
  return now.getUTCMonth() >= 5 ? now.getUTCFullYear() + 1 : now.getUTCFullYear()
}

interface MlhEvent {
  id?: string
  slug?: string
  name?: string
  startsAt?: string
  endsAt?: string
  /** digital = 纯线上，physical = 纯线下，hybrid = 混合 */
  formatType?: string
  location?: string
  websiteUrl?: string
  url?: string
  status?: string
  venueAddress?: {
    city?: string
    state?: string
    country?: string
  }
}

interface MlhPageData {
  props?: {
    upcomingEvents?: MlhEvent[]
    pastEvents?: MlhEvent[]
  }
}

/** 内嵌 JSON 是写在 HTML 属性里的，尖括号和引号都做过实体转义 */
function decodeEntities(input: string): string {
  return input
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

export function toRawEvent(event: MlhEvent): RawEvent | null {
  if (!event.name || !event.startsAt) return null

  const id = event.id || event.slug
  if (!id) return null

  const isOnline = event.formatType === 'digital'
  const homepage = event.websiteUrl || `https://www.mlh.com/events/${event.slug ?? id}`

  // 线上活动的 venueAddress 是占位值（city/state 都是 "FPH"），只有线下场次可用
  const address = isOnline
    ? undefined
    : [event.venueAddress?.city, event.venueAddress?.state].filter(Boolean).join(', ')

  return {
    source: 'mlh',
    source_id: id,
    source_url: homepage,
    title: event.name.trim(),
    organizer: 'Major League Hacking',
    location: isOnline ? '线上' : address || event.location,
    is_online: isOnline,
    start_date: event.startsAt,
    end_date: event.endsAt,
    // MLH 不提供报名截止时间，normalize 会回落到开始时间
    registration_url: homepage,
    themes: event.formatType === 'hybrid' ? ['线上+线下'] : [],
    tags: ['MLH'],
    country_code: isOnline ? undefined : event.venueAddress?.country,
  }
}

export function parseMlhPage(html: string): RawEvent[] {
  const match = html.match(PAGE_DATA)
  if (!match) return []

  let page: MlhPageData
  try {
    page = JSON.parse(decodeEntities(match[1]))
  } catch {
    // 页面结构变了就当本轮没抓到，交由上层报告失败，不要抛出中断整轮采集
    return []
  }

  // 只取 upcoming：pastEvents 里都是已结束的场次，对用户没有行动价值
  return (page.props?.upcomingEvents ?? [])
    .map(toRawEvent)
    .filter((event): event is RawEvent => event !== null)
}

export const mlhSource: EventSource = {
  name: 'mlh',
  homepage: 'https://www.mlh.com/seasons',
  region: 'overseas',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    const season = currentSeason(new Date())
    try {
      const html = await fetchText(mlhSeasonUrl(season), { timeoutMs })
      const events = parseMlhPage(html)
      if (events.length === 0) {
        return {
          source: 'mlh',
          events: [],
          error: '页面中未找到 Inertia 数据（data-page="app"），站点结构可能已变更',
        }
      }
      return { source: 'mlh', events: events.slice(0, limit) }
    } catch (error) {
      return {
        source: 'mlh',
        events: [],
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },
}
