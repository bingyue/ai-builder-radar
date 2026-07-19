import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ExistingRecord } from '../dedupe'
import type { EventInsert } from '../types'

/**
 * 写入需要绕过 RLS（events 表只对公众开放 SELECT），因此使用 service role key。
 * 该密钥只在本地/CI 的采集进程里使用，绝不能出现在前端或日志中。
 */
export interface SupabaseConfig {
  url: string
  serviceRoleKey: string
}

/** 用宽松的环境变量类型，方便测试直接传入字面量 */
export type EnvLike = Record<string, string | undefined>

export function readSupabaseConfig(env: EnvLike = process.env): SupabaseConfig | null {
  const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) return null
  return { url, serviceRoleKey }
}

export function createIngestClient(config: SupabaseConfig): SupabaseClient {
  return createClient(config.url, config.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/** 只取去重需要的字段，避免把整张表拉进内存 */
export async function fetchExisting(
  client: SupabaseClient,
  sources: string[]
): Promise<ExistingRecord[]> {
  const { data, error } = await client
    .from('events')
    .select('source, source_id, source_url')
    .in('source', sources)

  if (error) throw new Error(`读取已有活动失败: ${error.message}`)
  return (data ?? []).filter((row): row is ExistingRecord => Boolean(row.source && row.source_id))
}

export interface UpsertResult {
  written: number
}

export async function upsertEvents(
  client: SupabaseClient,
  events: EventInsert[]
): Promise<UpsertResult> {
  if (events.length === 0) return { written: 0 }

  // 分批写入，单次请求过大时 Supabase 会直接拒绝
  const BATCH_SIZE = 100
  let written = 0

  for (let i = 0; i < events.length; i += BATCH_SIZE) {
    const chunk = events.slice(i, i + BATCH_SIZE)
    const { error, data } = await client
      .from('events')
      .upsert(chunk, { onConflict: 'source,source_id', ignoreDuplicates: false })
      .select('id')

    if (error) throw new Error(`写入活动失败: ${error.message}`)
    written += data?.length ?? chunk.length
  }

  return { written }
}
