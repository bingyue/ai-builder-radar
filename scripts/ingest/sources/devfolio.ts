import { fetchJson } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

const ENDPOINT = 'https://api.devfolio.co/api/search/hackathons'

/** Devfolio 搜索接口只接受这两种状态，其余取值会返回 422 */
const LIST_TYPES = ['application_open', 'upcoming'] as const

interface DevfolioTheme {
  name?: string
}

interface DevfolioPrize {
  name?: string
  desc?: string
}

interface DevfolioHackathon {
  uuid: string
  name: string
  tagline?: string
  desc?: string
  slug?: string
  starts_at?: string
  ends_at?: string
  is_online?: boolean
  location?: string
  city?: string
  state?: string
  country?: string
  themes?: DevfolioTheme[]
  prizes?: DevfolioPrize[]
  participants_count?: number
  hackathon_setting?: {
    subdomain?: string
    site?: string
    reg_ends_at?: string
    external_apply_url?: string
  }
}

export interface DevfolioResponse {
  hits?: {
    hits?: { _source?: DevfolioHackathon }[]
  }
}

/** Devfolio 只给国家全名，这里映射常见国家用于 region 判断 */
const COUNTRY_CODES: Record<string, string> = {
  india: 'IN',
  'united states': 'US',
  usa: 'US',
  singapore: 'SG',
  china: 'CN',
  'hong kong': 'HK',
  taiwan: 'TW',
  japan: 'JP',
  'united kingdom': 'GB',
  germany: 'DE',
  canada: 'CA',
  australia: 'AU',
  vietnam: 'VN',
  indonesia: 'ID',
  nigeria: 'NG',
  brazil: 'BR',
  france: 'FR',
  uae: 'AE',
}

export function toRawEvent(item: DevfolioHackathon): RawEvent | null {
  if (!item.uuid || !item.name) return null

  const setting = item.hackathon_setting ?? {}
  const subdomain = setting.subdomain || item.slug
  if (!subdomain) return null

  const homepage = `https://${subdomain}.devfolio.co`
  const themes = (item.themes ?? []).map((t) => t.name).filter((n): n is string => Boolean(n))
  const prizeNames = (item.prizes ?? []).map((p) => p.name).filter((n): n is string => Boolean(n))

  const locationParts = [item.city, item.state, item.country].filter(Boolean)
  const location = item.is_online ? '线上' : item.location || locationParts.join(', ')

  return {
    source: 'devfolio',
    source_id: item.uuid,
    source_url: homepage,
    title: item.name.trim(),
    description: (item.tagline || item.desc || '').trim() || undefined,
    organizer: 'Devfolio',
    location: location || undefined,
    is_online: Boolean(item.is_online),
    start_date: item.starts_at,
    end_date: item.ends_at,
    registration_deadline: setting.reg_ends_at,
    registration_url: setting.external_apply_url || homepage,
    prize: prizeNames.length ? prizeNames.slice(0, 5).join(' / ') : undefined,
    resources: setting.site || undefined,
    themes,
    tags: ['Devfolio'],
    participants_count: item.participants_count,
    country_code: item.country ? COUNTRY_CODES[item.country.toLowerCase()] : undefined,
  }
}

/** 从搜索响应里抽出活动列表，供采集流程与测试共用 */
export function parseDevfolioResponse(response: DevfolioResponse): RawEvent[] {
  const events: RawEvent[] = []
  for (const hit of response.hits?.hits ?? []) {
    if (!hit._source) continue
    const raw = toRawEvent(hit._source)
    if (raw) events.push(raw)
  }
  return events
}

export const devfolioSource: EventSource = {
  name: 'devfolio',
  homepage: 'https://devfolio.co/hackathons',
  region: 'overseas',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    const collected = new Map<string, RawEvent>()

    try {
      for (const type of LIST_TYPES) {
        const response = await fetchJson<DevfolioResponse>(ENDPOINT, {
          method: 'POST',
          timeoutMs,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type,
            q: '',
            filter: 'all',
            prize_currency: 'USD',
            from: 0,
            size: Math.min(limit, 50),
          }),
        })

        for (const raw of parseDevfolioResponse(response)) {
          // 同一活动可能同时出现在 application_open 与 upcoming，用 uuid 收敛
          if (!collected.has(raw.source_id)) collected.set(raw.source_id, raw)
        }
      }
    } catch (error) {
      return {
        source: 'devfolio',
        events: [...collected.values()],
        error: error instanceof Error ? error.message : String(error),
      }
    }

    return { source: 'devfolio', events: [...collected.values()].slice(0, limit) }
  },
}
