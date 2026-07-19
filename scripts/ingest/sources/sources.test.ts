import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { parseDevfolioResponse, type DevfolioResponse } from './devfolio'
import { cleanPrize, parseDateRange, toRawEvent } from './devpost'
import { currentSeason, mlhSeasonUrl, parseMlhPage } from './mlh'

const fixture = (name: string) => fileURLToPath(new URL(`../__fixtures__/${name}`, import.meta.url))

/** 把 JSON 快照包回页面里，让测试走与线上完全相同的提取路径 */
async function mlhFixtureHtml(): Promise<string> {
  const json = await readFile(fixture('mlh-page.json'), 'utf-8')
  const escaped = json.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return `<html><body><script data-page="app" type="application/json">${escaped}</script></body></html>`
}

describe('devpost: parseDateRange', () => {
  it('解析年份只出现在末尾的区间', () => {
    assert.deepEqual(parseDateRange('Jul 15 - Aug 20, 2026'), {
      start: '2026-07-15',
      end: '2026-08-20',
    })
  })

  it('解析两端都带年份的区间', () => {
    assert.deepEqual(parseDateRange('Dec 20, 2026 - Jan 10, 2027'), {
      start: '2026-12-20',
      end: '2027-01-10',
    })
  })

  it('单个日期时起止相同', () => {
    assert.deepEqual(parseDateRange('Aug 20, 2026'), { start: '2026-08-20', end: '2026-08-20' })
  })

  it('无法解析时返回空对象而不是错误日期', () => {
    assert.deepEqual(parseDateRange('rolling deadline'), { start: undefined, end: undefined })
    assert.deepEqual(parseDateRange(undefined), {})
  })
})

describe('devpost: cleanPrize', () => {
  it('剥离 HTML 标签与实体', () => {
    assert.equal(
      cleanPrize('<span data-currency-value>50,000</span>&nbsp;in&nbsp;prizes'),
      '50,000 in prizes'
    )
  })

  it('空值返回 undefined', () => {
    assert.equal(cleanPrize(''), undefined)
    assert.equal(cleanPrize(undefined), undefined)
  })
})

describe('devpost: toRawEvent', () => {
  it('把接口记录转成 RawEvent', () => {
    const raw = toRawEvent({
      id: 12345,
      title: 'AI Agents Hackathon',
      url: 'https://ai-agents.devpost.com',
      organization_name: 'Devpost',
      submission_period_dates: 'Aug 01 - Aug 15, 2026',
      prize_amount: '<span>$25,000</span>',
      registrations_count: 900,
      themes: [{ name: 'Machine Learning/AI' }],
      displayed_location: { location: 'Online' },
    })

    assert.ok(raw)
    assert.equal(raw.source, 'devpost')
    assert.equal(raw.source_id, '12345')
    assert.equal(raw.start_date, '2026-08-01')
    assert.equal(raw.registration_deadline, '2026-08-15')
    assert.equal(raw.is_online, true)
    assert.equal(raw.prize, '$25,000')
  })

  it('补全协议相对 URL', () => {
    const raw = toRawEvent({ id: 1, title: 'X', url: '//x.devpost.com' })
    assert.equal(raw?.source_url, 'https://x.devpost.com')
  })

  it('缺少标题或链接时跳过', () => {
    assert.equal(toRawEvent({ id: 1, url: 'https://x.devpost.com' }), null)
    assert.equal(toRawEvent({ id: 1, title: 'X' }), null)
  })
})

describe('devfolio: parseDevfolioResponse', () => {
  it('解析真实接口响应快照', async () => {
    const response: DevfolioResponse = JSON.parse(
      await readFile(fixture('devfolio-search.json'), 'utf-8')
    )
    const events = parseDevfolioResponse(response)

    assert.ok(events.length >= 4)
    for (const event of events) {
      assert.equal(event.source, 'devfolio')
      assert.ok(event.source_id, '每条记录都应有 uuid')
      assert.match(event.source_url, /^https:\/\/[a-z0-9-]+\.devfolio\.co$/)
      assert.ok(event.start_date)
    }
  })

  it('保留主题、线上标记与国家信息', () => {
    const events = parseDevfolioResponse({
      hits: {
        hits: [
          {
            _source: {
              uuid: 'u1',
              name: 'Test Hack',
              slug: 'test-hack',
              is_online: true,
              country: 'India',
              themes: [{ name: 'AI/ML' }],
              prizes: [{ name: '1st Place' }, { name: '2nd Place' }],
              hackathon_setting: { subdomain: 'test-hack' },
            },
          },
        ],
      },
    })

    assert.equal(events.length, 1)
    assert.deepEqual(events[0].themes, ['AI/ML'])
    assert.equal(events[0].country_code, 'IN')
    assert.equal(events[0].location, '线上')
    assert.equal(events[0].prize, '1st Place / 2nd Place')
  })

  it('缺少 uuid 或名称时跳过', () => {
    const events = parseDevfolioResponse({
      hits: { hits: [{ _source: { uuid: '', name: 'X' } }, { _source: { uuid: 'u', name: '' } }] },
    })
    assert.equal(events.length, 0)
  })
})

describe('mlh: parseMlhPage', () => {
  it('从真实 Inertia 数据快照解析活动', async () => {
    const html = await mlhFixtureHtml()
    const events = parseMlhPage(html)

    assert.equal(events.length, 3, '只解析 upcomingEvents')
    for (const event of events) {
      assert.equal(event.source, 'mlh')
      assert.ok(event.title)
      assert.ok(event.start_date)
      assert.ok(event.source_id)
      assert.ok(event.registration_url)
      assert.match(event.registration_url, /^https?:\/\//)
    }
  })

  it('不收录 pastEvents 里的已结束场次', async () => {
    const page = JSON.parse(await readFile(fixture('mlh-page.json'), 'utf-8'))
    const pastName = page.props.pastEvents[0].name
    const titles = parseMlhPage(await mlhFixtureHtml()).map((e) => e.title)
    assert.ok(!titles.includes(pastName), `${pastName} 属于 pastEvents，不应被收录`)
  })

  it('按 formatType 判定线上线下', async () => {
    const events = parseMlhPage(await mlhFixtureHtml())
    const online = events.find((e) => e.is_online)
    assert.ok(online, '快照中应至少有一场线上活动')
    assert.equal(online.location, '线上')
    assert.equal(online.country_code, undefined, '线上活动的占位地址不应写入国家码')

    const offline = events.find((e) => !e.is_online)
    assert.ok(offline, '快照中应至少有一场线下活动')
    assert.ok(offline.location)
  })

  it('页面里没有 Inertia 数据时返回空数组', () => {
    assert.deepEqual(parseMlhPage('<html><body>nothing</body></html>'), [])
  })

  it('Inertia 数据不是合法 JSON 时返回空数组而不抛错', () => {
    assert.deepEqual(parseMlhPage('<script data-page="app">{ broken</script>'), [])
  })
})

describe('mlh: 赛季推算', () => {
  it('年中之后翻到下一赛季', () => {
    assert.equal(currentSeason(new Date('2026-07-18T00:00:00Z')), 2027)
    assert.equal(currentSeason(new Date('2026-06-01T00:00:00Z')), 2027)
  })

  it('上半年仍属当前赛季', () => {
    assert.equal(currentSeason(new Date('2026-03-01T00:00:00Z')), 2026)
  })

  it('拼出赛季页地址', () => {
    assert.equal(mlhSeasonUrl(2027), 'https://www.mlh.com/seasons/2027/events')
  })
})
