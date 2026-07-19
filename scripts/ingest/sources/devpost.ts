import { fetchJson, HttpError } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

/**
 * Devpost 的 JSON 列表接口。themes[]=ai-ml 让平台侧先做一轮 AI 过滤。
 */
const ENDPOINT =
  'https://devpost.com/api/hackathons?themes[]=ai-ml&status[]=upcoming&status[]=open&order_by=deadline'

interface DevpostHackathon {
  id?: number | string
  title?: string
  url?: string
  organization_name?: string
  submission_period_dates?: string
  time_left_to_submission?: string
  prize_amount?: string
  registrations_count?: number
  open_state?: string
  themes?: { id?: number; name?: string }[]
  displayed_location?: { location?: string }
}

interface DevpostResponse {
  hackathons?: DevpostHackathon[]
}

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
}

/**
 * Devpost 只提供人类可读的日期区间，形如：
 *   "Jul 15 - Aug 20, 2026" / "Jul 15, 2026 - Aug 20, 2026" / "Aug 20, 2026"
 * 年份可能只出现在末尾，需要回填给起始日期。
 */
export function parseDateRange(input: string | undefined): { start?: string; end?: string } {
  if (!input) return {}
  const text = input.replace(/\s+/g, ' ').trim()

  const parts = text.split(/\s*[-–—]\s*/)
  const trailingYear = text.match(/(\d{4})\s*$/)?.[1]

  const toIso = (segment: string): string | undefined => {
    const match = segment.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,\s*(\d{4}))?/i)
    if (!match) return undefined
    const month = MONTHS[match[1].toLowerCase()]
    if (month === undefined) return undefined
    const day = Number(match[2])
    const year = Number(match[3] ?? trailingYear)
    if (!year || !day) return undefined
    return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10)
  }

  if (parts.length === 1) {
    const only = toIso(parts[0])
    return { start: only, end: only }
  }
  return { start: toIso(parts[0]), end: toIso(parts[1]) }
}

/** prize_amount 会带 HTML 标签和 HTML 实体，展示前需要清洗 */
export function cleanPrize(input: string | undefined): string | undefined {
  if (!input) return undefined
  const text = input
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
  return text || undefined
}

export function toRawEvent(item: DevpostHackathon): RawEvent | null {
  if (!item.title || !item.url) return null

  const url = item.url.startsWith('//') ? `https:${item.url}` : item.url
  const { start, end } = parseDateRange(item.submission_period_dates)
  const themes = (item.themes ?? []).map((t) => t.name).filter((n): n is string => Boolean(n))
  const location = item.displayed_location?.location

  return {
    source: 'devpost',
    source_id: String(item.id ?? url),
    source_url: url,
    title: item.title.trim(),
    description: undefined,
    organizer: item.organization_name?.trim() || 'Devpost',
    location: location?.trim(),
    is_online: !location || /online|anywhere/i.test(location),
    start_date: start,
    end_date: end,
    // Devpost 的报名截止即作品提交截止
    registration_deadline: end,
    registration_url: url,
    prize: cleanPrize(item.prize_amount),
    themes,
    tags: ['Devpost'],
    participants_count: item.registrations_count,
  }
}

/**
 * Devpost 处于 AWS WAF 保护之下，纯 HTTP 请求会收到
 * `202 + x-amzn-waf-action: challenge`（需要浏览器执行 JS 挑战）。
 * 遇到这种情况给出可操作的提示，而不是让整轮采集失败。
 */
export function describeBlock(error: unknown): string {
  if (error instanceof HttpError) {
    const waf = error.hints['x-amzn-waf-action']
    if (waf) {
      return (
        `被 AWS WAF 拦截（HTTP ${error.status}, x-amzn-waf-action: ${waf}）。` +
        '该接口要求浏览器执行 JS 挑战，需改用浏览器自动化或带住宅出口的代理，详见 doc/ingest.md。'
      )
    }
    return `HTTP ${error.status}${error.hints.server ? ` (${error.hints.server})` : ''}`
  }
  return error instanceof Error ? error.message : String(error)
}

export const devpostSource: EventSource = {
  name: 'devpost',
  homepage: 'https://devpost.com/hackathons',
  region: 'overseas',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    try {
      const response = await fetchJson<DevpostResponse>(ENDPOINT, {
        timeoutMs,
        headers: { Referer: 'https://devpost.com/hackathons' },
      })
      const events = (response.hackathons ?? [])
        .map(toRawEvent)
        .filter((e): e is RawEvent => e !== null)
      return { source: 'devpost', events: events.slice(0, limit) }
    } catch (error) {
      return { source: 'devpost', events: [], error: describeBlock(error) }
    }
  },
}
