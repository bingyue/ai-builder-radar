import { fetchJson } from '../http'
import type { EventSource, FetchOptions, RawEvent, SourceResult } from '../types'

/**
 * DataFountain 竞赛平台。接口规范、参数听话，是国内结构化程度最好的源之一。
 */
const ENDPOINT = 'https://www.datafountain.cn/api/competitions'

interface DfNamed {
  name?: string
  nameCn?: string
}

interface DfCompetition {
  id?: number
  title?: string
  titleEn?: string
  introduction?: string
  startTime?: string
  endTime?: string
  reward?: string
  rewardType?: string
  /** 1 表示报名通道仍然开放 */
  isOpenSignup?: number
  state?: string
  tags?: DfNamed[]
  industries?: DfNamed[]
  organizers?: DfNamed[]
  teams?: number
  users?: number
}

export interface DataFountainResponse {
  cmpt?: {
    total?: number
    competitions?: DfCompetition[]
  }
}

function names(list: DfNamed[] | undefined): string[] {
  return (list ?? [])
    .map((item) => (item.nameCn || item.name || '').trim())
    .filter((name) => name.length > 0)
}

/** reward 是纯数字字符串（单位元），偶尔是描述性文本 */
function formatReward(reward?: string): string | undefined {
  const text = reward?.trim()
  if (!text) return undefined
  return /^\d+$/.test(text) ? `奖金池 ${Number(text).toLocaleString('zh-CN')} 元` : text
}

export function toRawEvent(item: DfCompetition): RawEvent | null {
  if (!item.id || !item.title) return null

  // 报名已关闭的比赛对用户没有行动价值，直接不收
  if (item.isOpenSignup !== 1) return null

  const url = `https://www.datafountain.cn/competitions/${item.id}`

  return {
    source: 'datafountain',
    source_id: String(item.id),
    source_url: url,
    title: item.title.trim(),
    description: item.introduction?.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() || undefined,
    organizer: names(item.organizers)[0] || 'DataFountain',
    location: '线上',
    is_online: true,
    start_date: item.startTime,
    end_date: item.endTime,
    // DataFountain 不单独给报名截止时间。isOpenSignup=1 时用赛事结束时间兜底，
    // 这是保守上界——不会把还能报名的比赛错误标成已截止。
    registration_deadline: item.endTime,
    registration_url: url,
    prize: formatReward(item.reward),
    themes: [...names(item.tags), ...names(item.industries)],
    tags: ['DataFountain'],
    participants_count: item.teams,
    country_code: 'CN',
  }
}

export function parseDataFountainResponse(response: DataFountainResponse): RawEvent[] {
  return (response.cmpt?.competitions ?? [])
    .map(toRawEvent)
    .filter((event): event is RawEvent => event !== null)
}

export const dataFountainSource: EventSource = {
  name: 'datafountain',
  homepage: 'https://www.datafountain.cn/competitions',
  region: 'domestic',

  async fetch({ limit, timeoutMs }: FetchOptions): Promise<SourceResult> {
    // 接口按更新时间倒序，多取一些再本地过滤掉报名已关闭的
    const url = `${ENDPOINT}?page=1&size=${Math.min(limit * 2, 100)}`
    try {
      const response = await fetchJson<DataFountainResponse>(url, {
        timeoutMs,
        headers: { Referer: 'https://www.datafountain.cn/competitions' },
      })
      return {
        source: 'datafountain',
        events: parseDataFountainResponse(response).slice(0, limit),
      }
    } catch (error) {
      return {
        source: 'datafountain',
        events: [],
        error: error instanceof Error ? error.message : String(error),
      }
    }
  },
}
