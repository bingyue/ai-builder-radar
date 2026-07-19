import { writeFile } from 'node:fs/promises'
import { dedupeBatch, splitAgainstExisting } from './dedupe'
import { isAiRelated, normalize, NormalizeError } from './normalize'
import { dataFountainSource } from './sources/datafountain'
import { devfolioSource } from './sources/devfolio'
import { devpostSource } from './sources/devpost'
import { mlhSource } from './sources/mlh'
import { tianchiSource } from './sources/tianchi'
import {
  createIngestClient,
  fetchExisting,
  readSupabaseConfig,
  upsertEvents,
} from './sinks/supabase'
import type { EventInsert, EventSource, RawEvent } from './types'

/**
 * 顺序即优先级：跨来源重复时保留靠前来源的版本。
 * 国内源排在前面——站点缺的就是国内活动，且它们的字段（报名截止、奖金）更全。
 */
export const ALL_SOURCES: EventSource[] = [
  tianchiSource,
  dataFountainSource,
  devpostSource,
  devfolioSource,
  mlhSource,
]

export interface CliOptions {
  dryRun: boolean
  sources: string[]
  limit: number
  timeoutMs: number
  aiOnly: boolean
  out?: string
}

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    dryRun: false,
    sources: ALL_SOURCES.map((s) => s.name),
    limit: 50,
    timeoutMs: 20_000,
    aiOnly: true,
  }

  for (const arg of argv) {
    if (arg === '--dry-run') options.dryRun = true
    else if (arg === '--all') options.aiOnly = false
    else if (arg.startsWith('--source=')) {
      options.sources = arg
        .slice('--source='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    } else if (arg.startsWith('--limit=')) {
      const value = Number(arg.slice('--limit='.length))
      if (Number.isFinite(value) && value > 0) options.limit = Math.floor(value)
    } else if (arg.startsWith('--timeout=')) {
      const value = Number(arg.slice('--timeout='.length))
      if (Number.isFinite(value) && value > 0) options.timeoutMs = Math.floor(value)
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice('--out='.length)
    }
  }

  return options
}

function log(message: string) {
  process.stdout.write(`${message}\n`)
}

export async function run(argv: string[]): Promise<number> {
  const options = parseArgs(argv)
  const selected = ALL_SOURCES.filter((s) => options.sources.includes(s.name))

  if (selected.length === 0) {
    log(`没有匹配的信息源。可选：${ALL_SOURCES.map((s) => s.name).join(', ')}`)
    return 1
  }

  log(`\n=== AIBuilderRadar 活动采集 ===`)
  log(`信息源: ${selected.map((s) => s.name).join(', ')}`)
  log(`单源上限: ${options.limit}  AI 过滤: ${options.aiOnly ? '开' : '关'}\n`)

  // 采集：各源之间互不阻塞，单源失败不影响整轮
  const raw: RawEvent[] = []
  const failures: string[] = []

  const results = await Promise.all(
    selected.map((source) => source.fetch({ limit: options.limit, timeoutMs: options.timeoutMs }))
  )

  for (const [index, result] of results.entries()) {
    const source = selected[index]
    if (result.error) {
      failures.push(`${source.name}: ${result.error}`)
      log(`  ✗ ${source.name.padEnd(10)} 采集失败 — ${result.error}`)
    } else {
      log(`  ✓ ${source.name.padEnd(10)} 抓取 ${result.events.length} 条`)
    }
    raw.push(...result.events)
  }

  if (raw.length === 0) {
    log('\n没有抓到任何活动。')
    failures.forEach((f) => log(`  失败原因 — ${f}`))
    return failures.length > 0 ? 1 : 0
  }

  // AI 相关性过滤
  const relevant = options.aiOnly ? raw.filter(isAiRelated) : raw
  log(`\n采集小计: ${raw.length} 条 → AI 相关 ${relevant.length} 条`)

  // 结构转换
  const normalized: EventInsert[] = []
  const rejected: string[] = []
  for (const item of relevant) {
    try {
      normalized.push(normalize(item))
    } catch (error) {
      if (error instanceof NormalizeError) rejected.push(error.message)
      else throw error
    }
  }
  if (rejected.length > 0) {
    log(`字段不完整被丢弃: ${rejected.length} 条`)
    rejected.slice(0, 5).forEach((r) => log(`    - ${r}`))
  }

  // 去重
  const { kept, dropped } = dedupeBatch(normalized)
  log(`去重: ${normalized.length} 条 → ${kept.length} 条（丢弃 ${dropped.length} 条重复）`)
  dropped.slice(0, 5).forEach((d) => log(`    - ${d.event.title} — ${d.reason}`))

  // 输出或写库
  const config = readSupabaseConfig()
  const dryRun = options.dryRun || !config

  if (options.out) {
    await writeFile(options.out, JSON.stringify(kept, null, 2), 'utf-8')
    log(`\n已写出 JSON: ${options.out}`)
  }

  if (dryRun) {
    if (!config && !options.dryRun) {
      log('\n未配置 SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY，自动进入 dry-run 模式。')
    }
    log(`\n--- dry-run 预览（${kept.length} 条）---`)
    for (const event of kept) {
      log(
        `  [${event.source}] ${event.title}\n` +
          `      ${event.start_date} → ${event.end_date ?? '?'} | 截止 ${event.registration_deadline} | ` +
          `${event.is_online ? '线上' : event.location} | ${event.region} | 推荐 ${event.recommendation_score}\n` +
          `      ${event.registration_url}`
      )
    }
    log(`\ndry-run 完成，未写入数据库。`)
    return failures.length > 0 && kept.length === 0 ? 1 : 0
  }

  const client = createIngestClient(config)
  const existing = await fetchExisting(client, [...new Set(kept.map((e) => e.source))])
  const { created, updated } = splitAgainstExisting(kept, existing)
  log(
    `\n数据库已有 ${existing.length} 条同源记录 → 新增 ${created.length} 条，更新 ${updated.length} 条`
  )

  const { written } = await upsertEvents(client, kept)
  log(`写入完成: ${written} 条`)

  if (failures.length > 0) {
    log(`\n以下信息源本轮未产出：`)
    failures.forEach((f) => log(`  - ${f}`))
  }

  return 0
}
