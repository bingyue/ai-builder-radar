import type { Event, EventAudience, EventRegion } from '@/types'

/**
 * 活动列表的筛选 / 排序 / 搜索逻辑。
 *
 * 抽成纯函数是为了两件事：客户端筛选组件和服务端接口共用同一套规则，
 * 以及这部分能被离线测试覆盖——它决定用户看到什么，出错代价比样式高得多。
 */

export type SortMode = 'deadline' | 'recommended' | 'latest'

export interface EventFilterState {
  region: EventRegion | 'all'
  audience: EventAudience | 'all'
  onlineOnly: boolean
  /** 隐藏已结束的活动，默认开启 */
  hideEnded: boolean
  query: string
  sort: SortMode
}

export const DEFAULT_FILTERS: EventFilterState = {
  region: 'all',
  audience: 'all',
  onlineOnly: false,
  hideEnded: true,
  query: '',
  sort: 'deadline',
}

/**
 * 地区匹配：global（全球线上）在国内和海外视角下都应出现，
 * 否则用户切到「国内」会看不到面向所有人的线上活动。
 */
export function matchesRegion(event: Event, region: EventRegion | 'all'): boolean {
  if (region === 'all') return true
  if (event.region === 'global') return true
  return event.region === region
}

export function matchesAudience(event: Event, audience: EventAudience | 'all'): boolean {
  if (audience === 'all') return true
  return event.audience.includes(audience) || event.audience.includes('all')
}

/** 在标题、简介、主办方、标签里做不区分大小写的子串匹配 */
export function matchesQuery(event: Event, query: string): boolean {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return true
  const haystack = [event.title, event.description, event.organizer, ...event.tags]
    .join(' ')
    .toLowerCase()
  return haystack.includes(keyword)
}

/** 距报名截止还有几天；已截止返回负数 */
export function daysUntilDeadline(event: Event, now: Date = new Date()): number {
  const deadline = new Date(`${event.registration_deadline}T23:59:59Z`).getTime()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return Math.floor((deadline - today) / 86_400_000)
}

/**
 * 紧急度分档，用于卡片角标和「即将截止」看板。
 * 分档而非精确天数，是因为用户真正需要的判断只有「要不要现在就报」。
 */
export type Urgency = 'expired' | 'today' | 'urgent' | 'soon' | 'normal'

export function urgencyOf(event: Event, now: Date = new Date()): Urgency {
  const days = daysUntilDeadline(event, now)
  if (days < 0) return 'expired'
  if (days === 0) return 'today'
  if (days <= 3) return 'urgent'
  if (days <= 7) return 'soon'
  return 'normal'
}

const SORTERS: Record<SortMode, (a: Event, b: Event) => number> = {
  // 截止早的排前面，已截止的沉底
  deadline: (a, b) => a.registration_deadline.localeCompare(b.registration_deadline),
  recommended: (a, b) =>
    b.recommendation_score - a.recommendation_score ||
    a.registration_deadline.localeCompare(b.registration_deadline),
  latest: (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
}

export function filterEvents(
  events: Event[],
  filters: Partial<EventFilterState> = {},
  now: Date = new Date()
): Event[] {
  const state = { ...DEFAULT_FILTERS, ...filters }

  const result = events.filter((event) => {
    if (state.hideEnded && event.status === 'ended') return false
    if (state.onlineOnly && !event.is_online) return false
    if (!matchesRegion(event, state.region)) return false
    if (!matchesAudience(event, state.audience)) return false
    if (!matchesQuery(event, state.query)) return false
    return true
  })

  const sorter = SORTERS[state.sort]
  // 按截止排序时，已截止的活动始终沉到最后，否则会顶在列表最前面
  return [...result].sort((a, b) => {
    if (state.sort === 'deadline') {
      const aExpired = urgencyOf(a, now) === 'expired'
      const bExpired = urgencyOf(b, now) === 'expired'
      if (aExpired !== bExpired) return aExpired ? 1 : -1
    }
    return sorter(a, b)
  })
}

/**
 * 「即将截止」看板 —— 活动站对应参考站点的「当前热点」：
 * 热点榜看的是多信源热度，活动站真正稀缺的信号是「再不报就来不及」。
 */
export function getExpiringSoon(events: Event[], days = 7, now: Date = new Date()): Event[] {
  return events
    .filter((event) => {
      if (event.status === 'ended') return false
      const remaining = daysUntilDeadline(event, now)
      return remaining >= 0 && remaining <= days
    })
    .sort((a, b) => a.registration_deadline.localeCompare(b.registration_deadline))
}

/**
 * 按日期分组，用于时间流视图（参考站点按天聚合的展示方式）。
 * 返回按日期升序的分组，方便直接渲染。
 */
export function groupByDate(events: Event[]): { date: string; events: Event[] }[] {
  const groups = new Map<string, Event[]>()
  for (const event of events) {
    const list = groups.get(event.start_date) ?? []
    list.push(event)
    groups.set(event.start_date, list)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => ({ date, events: list }))
}
