import type { EventAudience, EventRegion } from '@/types'
import type { EventInsert, RawEvent } from './types'

/** 追踪参数在去重时必须忽略，否则同一活动会因来源标记不同被判为两条 */
const TRACKING_PARAMS = /^(utm_|ref$|referrer$|source$|fbclid$|gclid$|mc_|spm$|from$)/i

/**
 * 规范化 URL，用于跨信息源去重：
 * 统一协议与小写域名、去掉 www 与追踪参数、去掉末尾斜杠。
 */
export function canonicalUrl(input: string): string {
  try {
    const url = new URL(input.trim())
    url.protocol = 'https:'
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, '')
    url.hash = ''
    for (const key of [...url.searchParams.keys()]) {
      if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key)
    }
    url.searchParams.sort()
    const search = url.searchParams.toString()
    const path = url.pathname.replace(/\/+$/, '')
    return `${url.origin}${path}${search ? `?${search}` : ''}`.toLowerCase()
  } catch {
    return input.trim().toLowerCase()
  }
}

/** 生成 URL 友好的 slug，保留中文，其余按连字符切分 */
export function slugify(title: string): string {
  const base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
  return base || 'event'
}

/** 基于来源 ID 生成短后缀，保证 slug 在跨来源同名时仍然唯一 */
export function slugSuffix(sourceId: string): string {
  let hash = 5381
  for (let i = 0; i < sourceId.length; i++) {
    hash = ((hash << 5) + hash + sourceId.charCodeAt(i)) >>> 0
  }
  return hash.toString(36).slice(0, 6)
}

/** 把各种时间表达（ISO 时间戳、日期、毫秒时间戳）统一成 yyyy-MM-dd */
export function toDateOnly(value: string | number | undefined | null): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  const date = typeof value === 'number' ? new Date(value) : new Date(value)
  if (Number.isNaN(date.getTime())) return undefined
  return date.toISOString().slice(0, 10)
}

export function deriveStatus(
  startDate: string,
  endDate: string | undefined,
  now: Date
): 'upcoming' | 'ongoing' | 'ended' {
  const today = now.toISOString().slice(0, 10)
  const end = endDate ?? startDate
  if (today < startDate) return 'upcoming'
  if (today > end) return 'ended'
  return 'ongoing'
}

const DOMESTIC_COUNTRIES = new Set(['CN', 'HK', 'MO', 'TW'])

export function deriveRegion(raw: RawEvent): EventRegion {
  const code = raw.country_code?.toUpperCase()
  if (code && DOMESTIC_COUNTRIES.has(code)) return 'domestic'
  if (!code && raw.is_online) return 'global'
  return 'overseas'
}

/** 不同平台的人群画像差异明显，按来源给默认受众，再用信号微调 */
export function deriveAudience(raw: RawEvent): EventAudience[] {
  const audience = new Set<EventAudience>()
  if (raw.source === 'mlh') audience.add('student')
  const text = `${raw.title} ${raw.description ?? ''}`.toLowerCase()
  if (/student|university|college|campus|高校|学生|大学生/.test(text)) audience.add('student')
  if (/startup|founder|venture|accelerator|创业|路演|孵化/.test(text)) audience.add('startup')
  if (/enterprise|industry|企业|产业|行业/.test(text)) audience.add('enterprise')
  audience.add('indie_dev')
  return [...audience]
}

/**
 * 推荐指数启发式：只用客观信号（规模、奖金）。
 * 主观点评（editor_note）留空，由人工补充，避免机器生成的判断冒充编辑观点。
 */
export function deriveScore(raw: RawEvent): number {
  let score = 3
  const participants = raw.participants_count ?? 0
  if (participants >= 2000) score += 1
  else if (participants > 0 && participants < 200) score -= 1
  if (raw.prize && /\$\s?[\d,]{4,}|[\d,]{5,}\s?(元|usd)|万元/i.test(raw.prize)) score += 1
  return Math.min(5, Math.max(1, score))
}

const AI_KEYWORDS = [
  'ai',
  'a.i.',
  'artificial intelligence',
  'machine learning',
  'deep learning',
  'llm',
  'genai',
  'generative',
  'agent',
  'rag',
  'nlp',
  'computer vision',
  'chatbot',
  'openai',
  'anthropic',
  'claude',
  'gpt',
  'gemini',
  'llama',
  'huggingface',
  'diffusion',
  'multimodal',
  'ml',
  '人工智能',
  '大模型',
  '智能体',
  '机器学习',
  '深度学习',
  '多模态',
  '算法',
  '数据挖掘',
  '自然语言',
  '计算机视觉',
]

/**
 * 判断活动是否与 AI 相关。
 *
 * 左边界要求关键词前是非字母数字，避免 "ai" 命中 "chair"、"ml" 命中 "html"；
 * 右边界额外放行常见词形后缀（agent→agentic/agents、llm→llms），
 * 否则 "Agentic Commerce Hackathon" 这类标题会被漏掉。
 */
const WORD_SUFFIX = '(?:s|es|ic|ics)?'

export function isAiRelated(raw: RawEvent): boolean {
  const haystack = [raw.title, raw.description, ...(raw.themes ?? []), ...(raw.tags ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return AI_KEYWORDS.some((keyword) => {
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return new RegExp(`(^|[^a-z0-9])${escaped}${WORD_SUFFIX}([^a-z0-9]|$)`, 'i').test(haystack)
  })
}

export class NormalizeError extends Error {}

/**
 * RawEvent → 可写入 events 表的结构。
 * 缺少关键时间或链接的记录会被拒绝，宁可少收也不写脏数据。
 */
export function normalize(raw: RawEvent, now: Date = new Date()): EventInsert {
  const title = raw.title?.trim()
  if (!title) throw new NormalizeError('缺少活动标题')

  const startDate = toDateOnly(raw.start_date)
  if (!startDate) throw new NormalizeError(`「${title}」缺少可解析的开始时间`)

  const endDate = toDateOnly(raw.end_date)
  const registrationUrl = (raw.registration_url || raw.source_url || '').trim()
  if (!registrationUrl) throw new NormalizeError(`「${title}」缺少报名链接`)

  // 报名截止缺省时按开始时间处理：宁可显示得更紧迫，也不误导用户还能报名
  const deadline = toDateOnly(raw.registration_deadline) ?? startDate

  const tags = [
    ...new Set([...(raw.themes ?? []), ...(raw.tags ?? [])].map((t) => t.trim()).filter(Boolean)),
  ]

  return {
    title,
    slug: `${slugify(title)}-${slugSuffix(`${raw.source}:${raw.source_id}`)}`,
    category: raw.category ?? 'hackathon',
    region: deriveRegion(raw),
    audience: deriveAudience(raw),
    organizer: raw.organizer?.trim() || raw.source,
    description: (raw.description?.trim() || title).slice(0, 500),
    // 部分来源会把完整街道地址塞进 location，卡片展示不下，截断到可读长度
    location: raw.location?.trim().slice(0, 120) || (raw.is_online ? '线上' : '待定'),
    is_online: raw.is_online ?? false,
    start_date: startDate,
    end_date: endDate,
    registration_deadline: deadline,
    registration_url: registrationUrl,
    prize: raw.prize?.trim() || undefined,
    resources: raw.resources?.trim() || undefined,
    tags: tags.slice(0, 12),
    recommendation_score: deriveScore(raw),
    featured: false,
    status: deriveStatus(startDate, endDate, now),
    source: raw.source,
    source_id: raw.source_id,
    source_url: canonicalUrl(raw.source_url),
  }
}
