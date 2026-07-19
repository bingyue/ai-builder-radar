import { fetchJson } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

/**
 * 阿里云天池大赛。
 *
 * 接口路径来自天池竞赛列表页加载的前端资源
 * （@ali/hmod-ace-2024-tianchi-competition-list），非官方公开 API，
 * 因此这里对字段做了充分的可选处理，接口调整时降级为少收而不是崩溃。
 *
 * isActive=1 只返回进行中的比赛，省去本地过滤；
 * 注意该参数必须传整数，传 true 会被服务端判为类型错误。
 */
const ENDPOINT = 'https://tianchi.aliyun.com/v3/proxy/competition/api/race/page'

interface TianchiTag {
  tagNameCn?: string
}

interface TianchiTrack {
  signupEndTime?: string
  introduction?: string
  tagsList?: TianchiTag[]
}

interface TianchiRace {
  raceId?: number
  name?: string
  nameEn?: string
  raceStartTime?: string
  raceEndTime?: string
  bonus?: number
  currency?: number
  teamCount?: number
  referUrl?: string
  trackList?: TianchiTrack[]
}

export interface TianchiResponse {
  data?: {
    total?: number
    list?: TianchiRace[]
  }
}

/**
 * 天池返回的是不带时区的北京时间字符串（"2026-07-17 00:00:00"）。
 * 直接交给 Date 会按运行机器的本地时区解释，在 UTC 的 CI 上会整体偏移 8 小时，
 * 足以让「今天截止」变成「昨天已截止」，所以必须显式补上 +08:00。
 */
export function parseBeijingTime(value: string | undefined): string | undefined {
  if (!value) return undefined
  const normalized = value.trim().replace(' ', 'T')
  const withZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(normalized) ? normalized : `${normalized}+08:00`
  const date = new Date(withZone)
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString()
}

/** currency 为 0 表示人民币，其余取值目前只见过美元 */
function formatBonus(bonus?: number, currency?: number): string | undefined {
  if (!bonus || bonus <= 0) return undefined
  return currency === 0 ? `奖金池 ${bonus.toLocaleString('zh-CN')} 元` : `奖金池 ${bonus.toLocaleString('en-US')} 美元`
}

export function toRawEvent(race: TianchiRace): RawEvent | null {
  if (!race.raceId || !race.name) return null

  // 赛题信息挂在 trackList 下，报名截止和标签都只在这一层
  const track = race.trackList?.[0] ?? {}
  const tags = (track.tagsList ?? [])
    .map((t) => t.tagNameCn)
    .filter((t): t is string => Boolean(t))

  const url = race.referUrl || `https://tianchi.aliyun.com/competition/entrance/${race.raceId}`

  return {
    source: 'tianchi',
    source_id: String(race.raceId),
    source_url: url,
    title: race.name.trim(),
    description: track.introduction?.replace(/\s+/g, ' ').trim() || undefined,
    organizer: '阿里云天池',
    // 天池赛事基本都是线上参赛
    location: '线上',
    is_online: true,
    start_date: parseBeijingTime(race.raceStartTime),
    end_date: parseBeijingTime(race.raceEndTime),
    // 部分赛题不提供 signupEndTime。此时不能让 normalize 回落到开始时间——
    // 进行中的比赛开始时间在过去，会被错误标成「报名已截止」。
    // 用赛事结束时间兜底：这些都是 isActive=1 的活跃赛事，是保守且不误导的上界。
    registration_deadline:
      parseBeijingTime(track.signupEndTime) ?? parseBeijingTime(race.raceEndTime),
    registration_url: url,
    prize: formatBonus(race.bonus, race.currency),
    themes: tags,
    tags: ['天池'],
    participants_count: race.teamCount,
    country_code: 'CN',
  }
}

export function parseTianchiResponse(response: TianchiResponse): RawEvent[] {
  return (response.data?.list ?? [])
    .map(toRawEvent)
    .filter((event): event is RawEvent => event !== null)
}

export const tianchiSource: EventSource = {
  name: 'tianchi',
  homepage: 'https://tianchi.aliyun.com/competition/gameList/activeList',
  region: 'domestic',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    const url = `${ENDPOINT}?pageNum=1&pageSize=${Math.min(limit, 100)}&isActive=1`
    try {
      const response = await fetchJson<TianchiResponse>(url, {
        timeoutMs,
        headers: { Referer: 'https://tianchi.aliyun.com/competition/gameList/activeList' },
      })
      return { source: 'tianchi', events: parseTianchiResponse(response).slice(0, limit) }
    } catch (error) {
      return {
        source: 'tianchi',
        events: [],
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },
}
