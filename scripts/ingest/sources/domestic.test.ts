import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import {
  parseDataFountainResponse,
  toRawEvent as dfToRawEvent,
  type DataFountainResponse,
} from './datafountain'
import {
  parseBeijingTime,
  parseTianchiResponse,
  toRawEvent as tcToRawEvent,
  type TianchiResponse,
} from './tianchi'

const fixture = (name: string) => fileURLToPath(new URL(`../__fixtures__/${name}`, import.meta.url))

describe('天池: parseBeijingTime', () => {
  it('把不带时区的北京时间显式解释为 UTC+8', () => {
    // 北京时间 08:00 == UTC 00:00，这条断言与运行机器的时区无关
    assert.equal(parseBeijingTime('2026-07-17 08:00:00'), '2026-07-17T00:00:00.000Z')
  })

  it('已带时区的时间原样解析', () => {
    assert.equal(parseBeijingTime('2026-07-17T00:00:00Z'), '2026-07-17T00:00:00.000Z')
  })

  it('非法输入返回 undefined', () => {
    assert.equal(parseBeijingTime('not-a-date'), undefined)
    assert.equal(parseBeijingTime(undefined), undefined)
  })
})

describe('天池: toRawEvent', () => {
  it('从赛题层取出报名截止与标签', () => {
    const raw = tcToRawEvent({
      raceId: 38,
      name: '美妆科技黑客松',
      raceStartTime: '2026-07-17 00:00:00',
      raceEndTime: '2026-10-27 23:59:59',
      bonus: 200000,
      currency: 0,
      teamCount: 47,
      referUrl: 'https://tianchi.aliyun.com/competition/entrance/532495',
      trackList: [
        {
          signupEndTime: '2026-10-20 23:59:59',
          introduction: '面向  高校学生\n开放报名',
          tagsList: [{ tagNameCn: '多模态' }, { tagNameCn: '智能体' }],
        },
      ],
    })

    assert.ok(raw)
    assert.equal(raw.source, 'tianchi')
    assert.equal(raw.source_id, '38')
    assert.equal(raw.country_code, 'CN')
    assert.equal(raw.is_online, true)
    assert.equal(raw.prize, '奖金池 200,000 元')
    assert.deepEqual(raw.themes, ['多模态', '智能体'])
    assert.equal(raw.description, '面向 高校学生 开放报名', '简介应折叠多余空白')
    assert.ok(raw.registration_deadline?.startsWith('2026-10-20'))
  })

  it('赛题缺少报名截止时用赛事结束时间兜底，而不是回落到开始时间', () => {
    // 进行中的比赛开始时间在过去，回落到开始时间会被判成「已截止」
    const raw = tcToRawEvent({
      raceId: 1,
      name: '进行中的比赛',
      raceStartTime: '2026-05-12 00:00:00',
      raceEndTime: '2026-09-30 23:59:59',
      trackList: [{ introduction: '无报名截止字段' }],
    })
    assert.ok(raw)
    assert.ok(raw.registration_deadline?.startsWith('2026-09-30'))
  })

  it('没有 referUrl 时按 raceId 拼出入口地址', () => {
    const raw = tcToRawEvent({ raceId: 99, name: 'X', raceStartTime: '2026-01-01 00:00:00' })
    assert.equal(raw?.source_url, 'https://tianchi.aliyun.com/competition/entrance/99')
  })

  it('零奖金不生成奖金文案', () => {
    const raw = tcToRawEvent({ raceId: 1, name: 'X', bonus: 0 })
    assert.equal(raw?.prize, undefined)
  })

  it('缺少 raceId 或名称时跳过', () => {
    assert.equal(tcToRawEvent({ name: 'X' }), null)
    assert.equal(tcToRawEvent({ raceId: 1 }), null)
  })

  it('解析真实接口快照', async () => {
    const response: TianchiResponse = JSON.parse(await readFile(fixture('tianchi-races.json'), 'utf-8'))
    const events = parseTianchiResponse(response)

    assert.equal(events.length, 3)
    for (const event of events) {
      assert.equal(event.source, 'tianchi')
      assert.equal(event.country_code, 'CN')
      assert.ok(event.start_date, '每条都应有开始时间')
      assert.match(event.source_url, /^https:\/\/tianchi\.aliyun\.com\//)
    }
  })
})

describe('DataFountain: toRawEvent', () => {
  const base = {
    id: 1169,
    title: 'AI 新睿人才计划',
    startTime: '2026-04-06T16:00:00.000Z',
    endTime: '2026-08-31T15:59:59.000Z',
    isOpenSignup: 1,
  }

  it('报名开放时用赛事结束时间兜底报名截止', () => {
    const raw = dfToRawEvent({ ...base, reward: '90000' })
    assert.ok(raw)
    assert.equal(raw.registration_deadline, '2026-08-31T15:59:59.000Z')
    assert.equal(raw.prize, '奖金池 90,000 元')
  })

  it('报名已关闭的比赛不收录', () => {
    assert.equal(dfToRawEvent({ ...base, isOpenSignup: 0 }), null)
    assert.equal(dfToRawEvent({ ...base, isOpenSignup: undefined }), null)
  })

  it('非数字奖金说明原样保留', () => {
    assert.equal(dfToRawEvent({ ...base, reward: '超级大礼包' })?.prize, '超级大礼包')
  })

  it('合并标签与行业作为主题，主办方取第一个', () => {
    const raw = dfToRawEvent({
      ...base,
      tags: [{ nameCn: '图像分割' }],
      industries: [{ nameCn: '智能制造' }],
      organizers: [{ name: ' 某公司 ' }, { name: '第二主办方' }],
    })
    assert.deepEqual(raw?.themes, ['图像分割', '智能制造'])
    assert.equal(raw?.organizer, '某公司')
  })

  it('剥离简介里的 HTML 标签', () => {
    const raw = dfToRawEvent({ ...base, introduction: '<p>赛题<br/>说明</p>' })
    assert.equal(raw?.description, '赛题 说明')
  })

  it('解析真实接口快照，只保留报名开放的比赛', async () => {
    const response: DataFountainResponse = JSON.parse(
      await readFile(fixture('datafountain-competitions.json'), 'utf-8')
    )
    const events = parseDataFountainResponse(response)
    const all = response.cmpt?.competitions ?? []

    assert.ok(events.length > 0)
    assert.ok(events.length < all.length, '快照里包含报名已关闭的比赛，应被过滤')
    for (const event of events) {
      assert.equal(event.source, 'datafountain')
      assert.match(event.source_url, /^https:\/\/www\.datafountain\.cn\/competitions\/\d+$/)
    }
  })
})
