import { fetchText } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

/**
 * MLH 赛季页面用 schema.org 微数据标注活动（itemProp="startDate" 等）。
 * 相比 Tailwind 原子类名，微数据属性是语义契约，页面改版时更稳定，
 * 因此解析锚点选它而不是 class。
 */
const EVENT_ANCHOR = 'itemType="https://schema.org/Event"'
const PAST_SECTION = /<h2[^>]*>\s*Past Events\s*<\/h2>/i

export function mlhSeasonUrl(season: number): string {
  return `https://mlh.io/seasons/${season}/events`
}

/** MLH 的赛季按学年划分，上半年仍属于上一赛季，年中之后翻到下一赛季 */
export function currentSeason(now: Date): number {
  return now.getUTCMonth() >= 5 ? now.getUTCFullYear() + 1 : now.getUTCFullYear()
}

function decodeEntities(input: string): string {
  return input
    .replace(/<!--.*?-->/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function metaContent(card: string, prop: string): string | undefined {
  const match = card.match(new RegExp(`itemProp="${prop}"\\s+content="([^"]*)"`, 'i'))
  return match ? decodeEntities(match[1]) : undefined
}

/** 活动 UUID 出现在素材 CDN 路径里，是 MLH 页面上唯一稳定的机器标识 */
function extractUuid(card: string): string | undefined {
  const match = card.match(/\/events\/([0-9a-f-]{16,})\//i)
  return match?.[1]
}

export function parseMlhEvents(html: string): RawEvent[] {
  // 赛季页把已结束活动放在 Past Events 之后，只取前半部分避免收录过期活动
  const pastIndex = html.search(PAST_SECTION)
  const scope = pastIndex > 0 ? html.slice(0, pastIndex) : html

  const segments = scope.split(EVENT_ANCHOR).slice(1)
  const events: RawEvent[] = []

  for (const segment of segments) {
    const card = segment.slice(0, 6000)

    const title =
      card.match(/<h4[^>]*>([^<]+)<\/h4>/i)?.[1] ??
      card.match(/<img[^>]+alt="([^"]+?)(?:\s+background)?"/i)?.[1]
    if (!title) continue

    const startDate = metaContent(card, 'startDate')
    if (!startDate) continue

    const uuid = extractUuid(card)
    const href = card.match(/^\s*href="([^"]+)"/)?.[1] ?? metaContent(card, 'url')
    const url = decodeEntities(href ?? '')
    if (!url) continue

    const attendance = metaContent(card, 'eventAttendanceMode') ?? ''
    const isOnline = /online/i.test(attendance)

    const placeName = card.match(/<span itemProp="name">([\s\S]*?)<\/span>/i)?.[1]
    const location = placeName ? decodeEntities(placeName) : undefined

    events.push({
      source: 'mlh',
      source_id: uuid ?? url,
      source_url: metaContent(card, 'url') ?? url,
      title: decodeEntities(title),
      organizer: 'Major League Hacking',
      location: isOnline ? '线上' : location,
      is_online: isOnline,
      start_date: startDate,
      end_date: metaContent(card, 'endDate'),
      registration_url: url,
      tags: ['MLH'],
      country_code: metaContent(card, 'addressCountry'),
    })
  }

  return events
}

export const mlhSource: EventSource = {
  name: 'mlh',
  homepage: 'https://mlh.io/seasons',
  region: 'overseas',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    const season = currentSeason(new Date())
    try {
      const html = await fetchText(mlhSeasonUrl(season), { timeoutMs })
      return { source: 'mlh', events: parseMlhEvents(html).slice(0, limit) }
    } catch (error) {
      return {
        source: 'mlh',
        events: [],
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },
}
