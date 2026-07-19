import { canonicalUrl } from './normalize'
import type { EventInsert } from './types'

export interface DedupeResult {
  kept: EventInsert[]
  /** 被判为重复而丢弃的记录，附带命中的去重键，便于排查误杀 */
  dropped: { event: EventInsert; reason: string }[]
}

/** 同一活动在同一来源的唯一标识 */
export function identityKey(event: EventInsert): string {
  return `${event.source}:${event.source_id}`
}

/**
 * 跨来源去重键：同一场黑客松可能同时出现在 Devpost 和 MLH，
 * 此时来源 ID 不同，只能靠规范化后的活动主页地址来判定。
 */
export function urlKeys(event: EventInsert): string[] {
  return [...new Set([canonicalUrl(event.source_url), canonicalUrl(event.registration_url)])]
}

/**
 * 批内去重。先按来源身份收敛，再按规范化 URL 收敛；
 * 先到先得，因此调用方应把更可信的来源排在前面。
 */
export function dedupeBatch(events: EventInsert[]): DedupeResult {
  const kept: EventInsert[] = []
  const dropped: DedupeResult['dropped'] = []
  const seenIdentity = new Set<string>()
  const seenUrl = new Set<string>()

  for (const event of events) {
    const identity = identityKey(event)
    if (seenIdentity.has(identity)) {
      dropped.push({ event, reason: `来源内重复 (${identity})` })
      continue
    }

    const urls = urlKeys(event)
    const hit = urls.find((url) => seenUrl.has(url))
    if (hit) {
      dropped.push({ event, reason: `跨来源重复 (${hit})` })
      continue
    }

    seenIdentity.add(identity)
    urls.forEach((url) => seenUrl.add(url))
    kept.push(event)
  }

  return { kept, dropped }
}

export interface ExistingRecord {
  source: string
  source_id: string
  source_url: string
}

/**
 * 与数据库已有记录比对，拆分出「新增」与「已存在」。
 * 已存在的记录仍会被 upsert（刷新时间、状态等），但报告里分开统计。
 */
export function splitAgainstExisting(
  events: EventInsert[],
  existing: ExistingRecord[]
): { created: EventInsert[]; updated: EventInsert[] } {
  const identities = new Set(existing.map((row) => `${row.source}:${row.source_id}`))
  const urls = new Set(existing.map((row) => canonicalUrl(row.source_url)))

  const created: EventInsert[] = []
  const updated: EventInsert[] = []

  for (const event of events) {
    const known = identities.has(identityKey(event)) || urlKeys(event).some((url) => urls.has(url))
    ;(known ? updated : created).push(event)
  }

  return { created, updated }
}
