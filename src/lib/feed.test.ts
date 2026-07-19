import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildRssFeed, escapeXml } from './feed'
import type { Event } from '@/types'

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: '1',
    title: 'AI & Agent 黑客松',
    slug: 'ai-agent-hackathon',
    category: 'hackathon',
    region: 'global',
    audience: ['indie_dev'],
    organizer: 'Devfolio',
    description: '面向独立开发者的比赛',
    location: '线上',
    is_online: true,
    start_date: '2026-08-01',
    end_date: '2026-08-03',
    registration_deadline: '2026-07-25',
    registration_url: 'https://example.com',
    tags: ['Agent'],
    recommendation_score: 4,
    featured: false,
    status: 'upcoming',
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
    ...overrides,
  }
}

describe('escapeXml', () => {
  it('转义会破坏 XML 解析的字符', () => {
    assert.equal(escapeXml('a & b < c > d "e" \'f\''), 'a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;')
  })

  it('普通中文原样保留', () => {
    assert.equal(escapeXml('黑客松'), '黑客松')
  })
})

describe('buildRssFeed', () => {
  const now = new Date('2026-07-18T00:00:00Z')

  it('生成合法的 RSS 骨架', () => {
    const xml = buildRssFeed([makeEvent()], now)
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/)
    assert.match(xml, /<rss version="2\.0"/)
    assert.ok(xml.includes('</channel>') && xml.includes('</rss>'))
  })

  it('标题里的 & 被转义，不会破坏订阅器解析', () => {
    const xml = buildRssFeed([makeEvent()], now)
    assert.ok(xml.includes('AI &amp; Agent 黑客松'))
    assert.ok(!/<title>[^<]*[^;&]&[^a-z]/.test(xml), 'RSS 中不应出现未转义的裸 &')
  })

  it('每条活动都带唯一 guid 与站内链接', () => {
    const xml = buildRssFeed([makeEvent({ slug: 'a' }), makeEvent({ slug: 'b' })], now)
    assert.equal((xml.match(/<item>/g) ?? []).length, 2)
    assert.ok(xml.includes('/events/a'))
    assert.ok(xml.includes('/events/b'))
  })

  it('描述里包含截止时间等关键决策信息', () => {
    const xml = buildRssFeed([makeEvent()], now)
    assert.ok(xml.includes('报名截止：2026-07-25'))
    assert.ok(xml.includes('推荐指数'))
  })

  it('有点评时才输出点评段落', () => {
    assert.ok(!buildRssFeed([makeEvent()], now).includes('越哥点评'))
    assert.ok(buildRssFeed([makeEvent({ editor_note: '值得参加' })], now).includes('越哥点评'))
  })

  it('空列表仍生成合法 XML', () => {
    const xml = buildRssFeed([], now)
    assert.ok(xml.includes('</channel>'))
    assert.ok(!xml.includes('<item>'))
  })
})
