import type { Event } from '@/types'

/**
 * 各信息源统一输出的中间结构。
 * 采集器只负责把原始数据抽成 RawEvent，字段语义与来源无关；
 * 转换为项目的 Event 结构由 normalize.ts 统一处理。
 */
export interface RawEvent {
  /** 信息源标识，如 devpost / devfolio / mlh */
  source: string
  /** 该信息源内的稳定唯一 ID，用于去重 */
  source_id: string
  /** 活动在信息源上的规范页面地址 */
  source_url: string
  title: string
  description?: string
  organizer?: string
  location?: string
  is_online?: boolean
  /** ISO 日期字符串 yyyy-MM-dd */
  start_date?: string
  end_date?: string
  registration_deadline?: string
  /** 报名地址，缺省时回落到 source_url */
  registration_url?: string
  prize?: string
  resources?: string
  themes?: string[]
  tags?: string[]
  /** 参与人数，用于推荐指数启发式打分 */
  participants_count?: number
  /** ISO 3166-1 alpha-2 国家码，用于判断 region */
  country_code?: string
  /** 活动性质，缺省按黑客松处理 */
  category?: Event['category']
}

/** 写入数据库的活动结构：id / created_at / updated_at 由数据库生成 */
export type EventInsert = Omit<Event, 'id' | 'created_at' | 'updated_at'> & {
  source: string
  source_id: string
  source_url: string
}

export interface SourceResult {
  source: string
  events: RawEvent[]
  /** 采集失败时的原因，用于汇总报告；非空表示该源本轮未产出 */
  error?: string
}

export interface EventSource {
  name: string
  /** 信息源说明，输出在运行报告里 */
  homepage: string
  /** 信源覆盖区域，用于报告分组 */
  region: 'domestic' | 'overseas'
  fetch(options: FetchOptions): Promise<SourceResult>
}

export interface FetchOptions {
  /** 单个信息源最多采集多少条 */
  limit: number
  /** 请求超时（毫秒） */
  timeoutMs: number
}
