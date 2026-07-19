import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  daysUntilDeadline,
  filterEvents,
  getExpiringSoon,
  groupByDate,
  matchesAudience,
  matchesQuery,
  matchesRegion,
  urgencyOf,
} from './filters'
import type { Event } from '@/types'

const NOW = new Date('2026-07-18T00:00:00Z')

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: overrides.id ?? '1',
    title: 'AI Agent 黑客松',
    slug: 'ai-agent-hackathon',
    category: 'hackathon',
    region: 'overseas',
    audience: ['indie_dev'],
    organizer: 'Devfolio',
    description: '面向独立开发者的 Agent 比赛',
    location: '线上',
    is_online: true,
    start_date: '2026-08-01',
    registration_deadline: '2026-07-25',
    registration_url: 'https://example.com',
    tags: ['Agent'],
    recommendation_score: 3,
    featured: false,
    status: 'upcoming',
    created_at: '2026-07-01T00:00:00Z',
    updated_at: '2026-07-01T00:00:00Z',
    ...overrides,
  }
}

describe('matchesRegion', () => {
  it('全球活动在任何地区视角下都可见', () => {
    const event = makeEvent({ region: 'global' })
    assert.ok(matchesRegion(event, 'domestic'))
    assert.ok(matchesRegion(event, 'overseas'))
  })

  it('区分国内与海外', () => {
    assert.ok(matchesRegion(makeEvent({ region: 'domestic' }), 'domestic'))
    assert.equal(matchesRegion(makeEvent({ region: 'domestic' }), 'overseas'), false)
  })

  it('all 放行全部', () => {
    assert.ok(matchesRegion(makeEvent({ region: 'domestic' }), 'all'))
  })
})

describe('matchesAudience', () => {
  it('命中声明的人群', () => {
    assert.ok(matchesAudience(makeEvent({ audience: ['student'] }), 'student'))
    assert.equal(matchesAudience(makeEvent({ audience: ['student'] }), 'startup'), false)
  })

  it('面向所有人的活动对任何人群都可见', () => {
    assert.ok(matchesAudience(makeEvent({ audience: ['all'] }), 'startup'))
  })
})

describe('matchesQuery', () => {
  it('匹配标题、简介、主办方与标签', () => {
    const event = makeEvent()
    assert.ok(matchesQuery(event, 'agent'))
    assert.ok(matchesQuery(event, '独立开发者'))
    assert.ok(matchesQuery(event, 'devfolio'))
  })

  it('不区分大小写，且忽略首尾空格', () => {
    assert.ok(matchesQuery(makeEvent(), '  DEVFOLIO '))
  })

  it('空查询放行全部', () => {
    assert.ok(matchesQuery(makeEvent(), ''))
  })

  it('无关关键词不命中', () => {
    assert.equal(matchesQuery(makeEvent(), '区块链'), false)
  })
})

describe('daysUntilDeadline / urgencyOf', () => {
  it('计算剩余天数', () => {
    assert.equal(daysUntilDeadline(makeEvent({ registration_deadline: '2026-07-25' }), NOW), 7)
    assert.equal(daysUntilDeadline(makeEvent({ registration_deadline: '2026-07-18' }), NOW), 0)
  })

  it('已截止返回负数', () => {
    assert.ok(daysUntilDeadline(makeEvent({ registration_deadline: '2026-07-10' }), NOW) < 0)
  })

  it('按紧急度分档', () => {
    assert.equal(urgencyOf(makeEvent({ registration_deadline: '2026-07-10' }), NOW), 'expired')
    assert.equal(urgencyOf(makeEvent({ registration_deadline: '2026-07-18' }), NOW), 'today')
    assert.equal(urgencyOf(makeEvent({ registration_deadline: '2026-07-20' }), NOW), 'urgent')
    assert.equal(urgencyOf(makeEvent({ registration_deadline: '2026-07-24' }), NOW), 'soon')
    assert.equal(urgencyOf(makeEvent({ registration_deadline: '2026-09-01' }), NOW), 'normal')
  })
})

describe('filterEvents', () => {
  const events = [
    makeEvent({ id: '1', registration_deadline: '2026-08-20', recommendation_score: 5 }),
    makeEvent({ id: '2', registration_deadline: '2026-07-20', recommendation_score: 3 }),
    makeEvent({ id: '3', registration_deadline: '2026-07-01', status: 'ended' }),
    makeEvent({ id: '4', registration_deadline: '2026-07-22', is_online: false, region: 'domestic' }),
  ]

  it('默认隐藏已结束活动', () => {
    const result = filterEvents(events, {}, NOW)
    assert.ok(!result.some((e) => e.id === '3'))
  })

  it('可以显示已结束活动', () => {
    const result = filterEvents(events, { hideEnded: false }, NOW)
    assert.ok(result.some((e) => e.id === '3'))
  })

  it('默认按截止时间升序，已截止的沉底', () => {
    const result = filterEvents(events, { hideEnded: false }, NOW)
    assert.equal(result.at(-1)?.id, '3', '已截止的活动应排在最后')
    assert.equal(result[0].id, '2', '最早截止的排最前')
  })

  it('按推荐指数排序', () => {
    const result = filterEvents(events, { sort: 'recommended' }, NOW)
    assert.equal(result[0].id, '1')
  })

  it('只看线上', () => {
    const result = filterEvents(events, { onlineOnly: true }, NOW)
    assert.ok(!result.some((e) => e.id === '4'))
  })

  it('组合筛选：国内 + 关键词', () => {
    const result = filterEvents(events, { region: 'domestic', query: 'Agent' }, NOW)
    assert.equal(result.length, 1)
    assert.equal(result[0].id, '4')
  })

  it('不修改传入的数组', () => {
    const input = [...events]
    filterEvents(input, { sort: 'recommended' }, NOW)
    assert.deepEqual(
      input.map((e) => e.id),
      events.map((e) => e.id)
    )
  })

  it('无匹配时返回空数组', () => {
    assert.deepEqual(filterEvents(events, { query: '不存在的关键词' }, NOW), [])
  })
})

describe('getExpiringSoon', () => {
  it('只返回未来 7 天内截止的活动，按紧急度排序', () => {
    const events = [
      makeEvent({ id: 'a', registration_deadline: '2026-07-24' }),
      makeEvent({ id: 'b', registration_deadline: '2026-07-19' }),
      makeEvent({ id: 'c', registration_deadline: '2026-09-01' }),
      makeEvent({ id: 'd', registration_deadline: '2026-07-01' }),
    ]
    const result = getExpiringSoon(events, 7, NOW)
    assert.deepEqual(
      result.map((e) => e.id),
      ['b', 'a']
    )
  })

  it('排除已结束的活动', () => {
    const events = [makeEvent({ registration_deadline: '2026-07-20', status: 'ended' })]
    assert.equal(getExpiringSoon(events, 7, NOW).length, 0)
  })
})

describe('groupByDate', () => {
  it('按开始日期分组并升序排列', () => {
    const events = [
      makeEvent({ id: 'a', start_date: '2026-08-05' }),
      makeEvent({ id: 'b', start_date: '2026-08-01' }),
      makeEvent({ id: 'c', start_date: '2026-08-01' }),
    ]
    const groups = groupByDate(events)
    assert.equal(groups.length, 2)
    assert.equal(groups[0].date, '2026-08-01')
    assert.equal(groups[0].events.length, 2)
    assert.equal(groups[1].date, '2026-08-05')
  })

  it('空输入返回空分组', () => {
    assert.deepEqual(groupByDate([]), [])
  })
})
