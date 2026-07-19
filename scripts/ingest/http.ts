/** 采集器统一的 HTTP 客户端：固定 UA、超时、有限重试。 */

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 ' +
  '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** 部分 WAF 会用响应头说明拦截原因，保留下来便于排查 */
    readonly hints: Record<string, string> = {}
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

const HINT_HEADERS = ['x-amzn-waf-action', 'cf-mitigated', 'server', 'retry-after']

export interface RequestOptions {
  timeoutMs?: number
  retries?: number
  headers?: Record<string, string>
  method?: 'GET' | 'POST'
  body?: string
}

async function once(url: string, options: RequestOptions): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 20_000)
  try {
    return await fetch(url, {
      method: options.method ?? 'GET',
      body: options.body,
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': USER_AGENT,
        'Accept-Language': 'zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7',
        ...options.headers,
      },
    })
  } finally {
    clearTimeout(timer)
  }
}

async function request(url: string, options: RequestOptions): Promise<Response> {
  const retries = options.retries ?? 2
  let lastError: unknown

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await once(url, options)

      const hints: Record<string, string> = {}
      for (const name of HINT_HEADERS) {
        const value = response.headers.get(name)
        if (value) hints[name] = value
      }

      // WAF 挑战会返回 202 —— 落在 response.ok 的成功区间内，但响应体是空的。
      // 不显式识别的话，真实原因会被后续的 JSON 解析错误掩盖。
      if (hints['x-amzn-waf-action'] || hints['cf-mitigated']) {
        throw new HttpError(`${response.status} 被 WAF 挑战拦截`, response.status, hints)
      }

      if (response.ok) return response

      const error = new HttpError(
        `${response.status} ${response.statusText || ''}`.trim(),
        response.status,
        hints
      )
      // 4xx 属于确定性失败（鉴权、拦截、参数错误），重试没有意义
      if (response.status < 500) throw error
      lastError = error
    } catch (error) {
      if (error instanceof HttpError && error.status < 500) throw error
      lastError = error
    }

    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt))
    }
  }

  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export async function fetchJson<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const response = await request(url, {
    ...options,
    headers: { Accept: 'application/json, text/plain, */*', ...options.headers },
  })
  return (await response.json()) as T
}

export async function fetchText(url: string, options: RequestOptions = {}): Promise<string> {
  const response = await request(url, {
    ...options,
    headers: {
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      ...options.headers,
    },
  })
  return await response.text()
}
