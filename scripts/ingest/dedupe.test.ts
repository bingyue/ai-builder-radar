import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { dedupeBatch, identityKey, splitAgainstExisting, urlKeys } from './dedupe'
import { normalize } from './normalize'
import type { EventInsert, RawEvent } from './types'

function build(overrides: Partial<RawEvent>): EventInsert {
  const raw: RawEvent = {
    source: 'devfolio',
    source_id: 'id-1',
    source_url: 'https://hack.example.com',
    title: 'AI Hackathon',
    start_date: '2026-08-01',
    end_date: '2026-08-03',
    registration_url: 'https://hack.example.com',
    ...overrides,
  }
  return normalize(raw, new Date('2026-07-18T00:00:00Z'))
}

describe('identityKey / urlKeys', () => {
  it('身份键由来源与来源 ID 组成', () => {
    assert.equal(identityKey(build({})), 'devfolio:id-1')
  })

  it('来源页与报名页相同时只产出一个 URL 键', () => {
    assert.equal(urlKeys(build({})).length, 1)
  })

  it('来源页与报名页不同时都参与去重', () => {
    const keys = urlKeys(build({ registration_url: 'https://apply.example.com' }))
    assert.equal(keys.length, 2)
  })
})

describe('dedupeBatch', () => {
  it('丢弃同一来源的重复 ID', () => {
    const { kept, dropped } = dedupeBatch([build({}), build({})])
    assert.equal(kept.length, 1)
    assert.equal(dropped.length, 1)
    assert.match(dropped[0].reason, /来源内重复/)
  })

  it('丢弃不同来源但指向同一活动页的记录', () => {
    const { kept, dropped } = dedupeBatch([
      build({ source: 'devpost', source_id: 'dp-1' }),
      build({ source: 'mlh', source_id: 'mlh-1' }),
    ])
    assert.equal(kept.length, 1)
    assert.equal(kept[0].source, 'devpost', '应保留排在前面的高优先级来源')
    assert.match(dropped[0].reason, /跨来源重复/)
  })

  it('追踪参数不同的同一链接判为重复', () => {
    const { kept } = dedupeBatch([
      build({ source: 'devpost', source_id: 'a', source_url: 'https://hack.example.com/' }),
      build({
        source: 'mlh',
        source_id: 'b',
        source_url: 'https://hack.example.com/?utm_source=mlh',
      }),
    ])
    assert.equal(kept.length, 1)
  })

  it('保留真正不同的活动', () => {
    const { kept } = dedupeBatch([
      build({
        source_id: 'a',
        source_url: 'https://one.example.com',
        registration_url: 'https://one.example.com',
      }),
      build({
        source_id: 'b',
        source_url: 'https://two.example.com',
        registration_url: 'https://two.example.com',
      }),
    ])
    assert.equal(kept.length, 2)
  })

  it('空输入返回空结果', () => {
    const { kept, dropped } = dedupeBatch([])
    assert.equal(kept.length, 0)
    assert.equal(dropped.length, 0)
  })
})

describe('splitAgainstExisting', () => {
  it('按来源身份识别数据库中已有的活动', () => {
    const event = build({})
    const { created, updated } = splitAgainstExisting(
      [event],
      [{ source: 'devfolio', source_id: 'id-1', source_url: 'https://other.example.com' }]
    )
    assert.equal(created.length, 0)
    assert.equal(updated.length, 1)
  })

  it('按规范化 URL 识别换了来源 ID 的同一活动', () => {
    const event = build({ source_id: 'new-id' })
    const { created, updated } = splitAgainstExisting(
      [event],
      [{ source: 'devfolio', source_id: 'old-id', source_url: 'https://hack.example.com/' }]
    )
    assert.equal(created.length, 0)
    assert.equal(updated.length, 1)
  })

  it('数据库为空时全部计为新增', () => {
    const { created, updated } = splitAgainstExisting([build({})], [])
    assert.equal(created.length, 1)
    assert.equal(updated.length, 0)
  })
})
