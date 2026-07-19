import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  canonicalUrl,
  deriveRegion,
  deriveScore,
  deriveStatus,
  isAiRelated,
  normalize,
  NormalizeError,
  slugify,
  toDateOnly,
} from './normalize'
import type { RawEvent } from './types'

function makeRaw(overrides: Partial<RawEvent> = {}): RawEvent {
  return {
    source: 'devfolio',
    source_id: 'abc123',
    source_url: 'https://example.devfolio.co',
    title: 'AI Agent Hackathon',
    start_date: '2026-08-01T00:00:00Z',
    end_date: '2026-08-03T00:00:00Z',
    registration_deadline: '2026-07-25T00:00:00Z',
    registration_url: 'https://example.devfolio.co',
    ...overrides,
  }
}

describe('canonicalUrl', () => {
  it('剥离追踪参数，使同一活动的不同来源链接归一', () => {
    assert.equal(
      canonicalUrl('https://s3.hackprix.tech/?utm_source=mlh&utm_medium=referral'),
      canonicalUrl('https://s3.hackprix.tech/')
    )
  })

  it('剥离国内站点常用的 spm / from 追踪参数', () => {
    assert.equal(
      canonicalUrl('https://tianchi.aliyun.com/competition/1?spm=a2c22.123&from=search'),
      'https://tianchi.aliyun.com/competition/1'
    )
  })

  it('统一协议、www 前缀与末尾斜杠', () => {
    assert.equal(
      canonicalUrl('http://www.Devpost.com/hackathons/'),
      'https://devpost.com/hackathons'
    )
  })

  it('保留有意义的查询参数并排序', () => {
    assert.equal(canonicalUrl('https://a.com/x?b=2&a=1'), 'https://a.com/x?a=1&b=2')
  })

  it('无法解析的输入回落为规范化字符串而不抛错', () => {
    assert.equal(canonicalUrl('  Not A URL '), 'not a url')
  })
})

describe('slugify', () => {
  it('把标题转成 URL 安全的 slug', () => {
    assert.equal(slugify('OpenAI Hackathon 2026: Summer!'), 'openai-hackathon-2026-summer')
  })

  it('保留中文字符', () => {
    assert.equal(slugify('AI 创业大赛'), 'ai-创业大赛')
  })

  it('空标题回落为默认值', () => {
    assert.equal(slugify('!!!'), 'event')
  })
})

describe('toDateOnly', () => {
  it('把 ISO 时间戳截断为日期', () => {
    assert.equal(toDateOnly('2026-08-01T14:30:00+08:00'), '2026-08-01')
  })

  it('支持毫秒时间戳（国内接口常见）', () => {
    assert.equal(toDateOnly(Date.UTC(2026, 7, 1)), '2026-08-01')
  })

  it('非法输入返回 undefined', () => {
    assert.equal(toDateOnly('not-a-date'), undefined)
    assert.equal(toDateOnly(undefined), undefined)
    assert.equal(toDateOnly(''), undefined)
  })
})

describe('deriveStatus', () => {
  const now = new Date('2026-08-02T00:00:00Z')

  it('区分未开始 / 进行中 / 已结束', () => {
    assert.equal(deriveStatus('2026-09-01', '2026-09-03', now), 'upcoming')
    assert.equal(deriveStatus('2026-08-01', '2026-08-03', now), 'ongoing')
    assert.equal(deriveStatus('2026-07-01', '2026-07-03', now), 'ended')
  })

  it('无结束时间时按单日活动处理', () => {
    assert.equal(deriveStatus('2026-08-02', undefined, now), 'ongoing')
    assert.equal(deriveStatus('2026-08-01', undefined, now), 'ended')
  })
})

describe('deriveRegion', () => {
  it('中国大陆及港澳台归为 domestic', () => {
    assert.equal(deriveRegion(makeRaw({ country_code: 'CN' })), 'domestic')
    assert.equal(deriveRegion(makeRaw({ country_code: 'tw' })), 'domestic')
  })

  it('线上且无国家信息归为 global', () => {
    assert.equal(deriveRegion(makeRaw({ is_online: true })), 'global')
  })

  it('其余归为 overseas', () => {
    assert.equal(deriveRegion(makeRaw({ country_code: 'US' })), 'overseas')
  })
})

describe('deriveScore', () => {
  it('大型活动加分，小型活动减分', () => {
    assert.equal(deriveScore(makeRaw({ participants_count: 5000 })), 4)
    assert.equal(deriveScore(makeRaw({ participants_count: 50 })), 2)
  })

  it('识别人民币奖金表述', () => {
    assert.equal(deriveScore(makeRaw({ prize: '一等奖 10万元' })), 4)
  })

  it('无信号时保持中位 3 分', () => {
    assert.equal(deriveScore(makeRaw()), 3)
  })

  it('分数始终落在 1-5 区间', () => {
    const score = deriveScore(makeRaw({ participants_count: 100000, prize: '$100,000' }))
    assert.ok(score >= 1 && score <= 5)
  })
})

describe('isAiRelated', () => {
  it('命中标题或主题里的 AI 关键词', () => {
    assert.ok(isAiRelated(makeRaw({ title: 'Agentic Commerce Hackathon' })))
    assert.ok(isAiRelated(makeRaw({ title: 'Build Days', themes: ['Machine Learning'] })))
    assert.ok(isAiRelated(makeRaw({ title: '大模型应用挑战赛' })))
    assert.ok(isAiRelated(makeRaw({ title: '全国计算机视觉算法大赛' })))
  })

  it('匹配关键词的常见词形变化', () => {
    assert.ok(isAiRelated(makeRaw({ title: 'Agentic Commerce Hackathon' })), 'agent → agentic')
    assert.ok(isAiRelated(makeRaw({ title: 'Build AI Agents Fast' })), 'agent → agents')
    assert.ok(isAiRelated(makeRaw({ title: 'LLMs for Everyone' })), 'llm → llms')
  })

  it('不把包含 ai/ml 字母的普通单词当作 AI 活动', () => {
    assert.equal(isAiRelated(makeRaw({ title: 'Chairs and Emails Hackathon', themes: [] })), false)
    assert.equal(isAiRelated(makeRaw({ title: 'HTML & CSS Jam', themes: [] })), false)
  })
})

describe('normalize', () => {
  const now = new Date('2026-07-18T00:00:00Z')

  it('把 RawEvent 转成完整的 Event 结构', () => {
    const event = normalize(makeRaw({ participants_count: 3000 }), now)

    assert.equal(event.title, 'AI Agent Hackathon')
    assert.equal(event.category, 'hackathon')
    assert.equal(event.start_date, '2026-08-01')
    assert.equal(event.end_date, '2026-08-03')
    assert.equal(event.registration_deadline, '2026-07-25')
    assert.equal(event.status, 'upcoming')
    assert.equal(event.featured, false)
    assert.equal(event.source, 'devfolio')
    assert.equal(event.source_id, 'abc123')
    assert.ok(event.slug.startsWith('ai-agent-hackathon-'))
    assert.ok(event.audience.includes('indie_dev'))
  })

  it('尊重来源指定的活动分类', () => {
    const event = normalize(makeRaw({ category: 'startup_competition' }), now)
    assert.equal(event.category, 'startup_competition')
  })

  it('缺少报名截止时回落到开始时间', () => {
    const event = normalize(makeRaw({ registration_deadline: undefined }), now)
    assert.equal(event.registration_deadline, '2026-08-01')
  })

  it('截断过长的地址，避免撑破卡片布局', () => {
    const event = normalize(makeRaw({ location: 'A'.repeat(300) }), now)
    assert.equal(event.location.length, 120)
  })

  it('不写入机器生成的编辑点评', () => {
    const event = normalize(makeRaw(), now)
    assert.equal(event.editor_note, undefined)
  })

  it('缺少标题或开始时间时拒绝写入', () => {
    assert.throws(() => normalize(makeRaw({ title: '' }), now), NormalizeError)
    assert.throws(() => normalize(makeRaw({ start_date: undefined }), now), NormalizeError)
  })

  it('缺少报名链接时回落到来源页面', () => {
    const event = normalize(makeRaw({ registration_url: undefined }), now)
    assert.equal(event.registration_url, 'https://example.devfolio.co')
  })

  it('相同来源 ID 生成稳定 slug，不同来源 ID 生成不同 slug', () => {
    const a = normalize(makeRaw(), now)
    const b = normalize(makeRaw(), now)
    const c = normalize(makeRaw({ source_id: 'different' }), now)
    assert.equal(a.slug, b.slug)
    assert.notEqual(a.slug, c.slug)
  })
})
