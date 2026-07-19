import assert from 'node:assert/strict'
import { afterEach, describe, it } from 'node:test'
import { fetchJson, fetchText, HttpError } from './http'
import { describeBlock } from './sources/devpost'

const realFetch = globalThis.fetch

function stubFetch(response: Response) {
  globalThis.fetch = async () => response
}

afterEach(() => {
  globalThis.fetch = realFetch
})

describe('WAF 挑战识别', () => {
  it('把 202 + x-amzn-waf-action 识别为拦截，而不是当成成功响应', async () => {
    // WAF 用 202 回应挑战：状态码落在 response.ok 区间内，但响应体为空。
    stubFetch(
      new Response('', {
        status: 202,
        headers: { 'x-amzn-waf-action': 'challenge', server: 'awselb/2.0' },
      })
    )

    await assert.rejects(
      () => fetchJson('https://devpost.com/api/hackathons', { retries: 0 }),
      (error: unknown) => {
        assert.ok(error instanceof HttpError, '应抛出 HttpError 而不是 JSON 解析错误')
        assert.equal(error.status, 202)
        assert.equal(error.hints['x-amzn-waf-action'], 'challenge')
        return true
      }
    )
  })

  it('把拦截翻译成可操作的中文提示', () => {
    const message = describeBlock(
      new HttpError('202 被 WAF 挑战拦截', 202, { 'x-amzn-waf-action': 'challenge' })
    )
    assert.match(message, /AWS WAF/)
    assert.match(message, /doc\/ingest\.md/)
  })

  it('普通 HTTP 错误按原样描述', () => {
    assert.match(describeBlock(new HttpError('403', 403, {})), /HTTP 403/)
    assert.match(describeBlock(new Error('socket hang up')), /socket hang up/)
  })
})

describe('fetchText / fetchJson', () => {
  it('正常响应直接返回内容', async () => {
    stubFetch(new Response('<html>ok</html>', { status: 200 }))
    assert.equal(await fetchText('https://example.com', { retries: 0 }), '<html>ok</html>')
  })

  it('4xx 不重试，直接抛出', async () => {
    let calls = 0
    globalThis.fetch = async () => {
      calls++
      return new Response('nope', { status: 403 })
    }
    await assert.rejects(() => fetchJson('https://example.com', { retries: 3 }))
    assert.equal(calls, 1, '确定性失败不应重试')
  })

  it('5xx 会重试到上限', async () => {
    let calls = 0
    globalThis.fetch = async () => {
      calls++
      return new Response('boom', { status: 503 })
    }
    await assert.rejects(() => fetchJson('https://example.com', { retries: 2 }))
    assert.equal(calls, 3, '首次 + 2 次重试')
  })
})
