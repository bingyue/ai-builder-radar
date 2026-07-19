import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ALL_SOURCES, parseArgs } from './index'
import { readSupabaseConfig } from './sinks/supabase'

describe('parseArgs', () => {
  it('默认采集全部信息源并开启 AI 过滤', () => {
    const options = parseArgs([])
    assert.equal(options.dryRun, false)
    assert.equal(options.aiOnly, true)
    assert.deepEqual(
      options.sources,
      ALL_SOURCES.map((s) => s.name)
    )
  })

  it('识别 --dry-run 与 --all', () => {
    const options = parseArgs(['--dry-run', '--all'])
    assert.equal(options.dryRun, true)
    assert.equal(options.aiOnly, false)
  })

  it('解析 --source 列表', () => {
    assert.deepEqual(parseArgs(['--source=mlh,devfolio']).sources, ['mlh', 'devfolio'])
  })

  it('解析 --limit / --timeout / --out', () => {
    const options = parseArgs(['--limit=10', '--timeout=5000', '--out=/tmp/a.json'])
    assert.equal(options.limit, 10)
    assert.equal(options.timeoutMs, 5000)
    assert.equal(options.out, '/tmp/a.json')
  })

  it('忽略非法的数值参数，保留默认值', () => {
    const options = parseArgs(['--limit=abc', '--timeout=-5'])
    assert.equal(options.limit, 50)
    assert.equal(options.timeoutMs, 20_000)
  })
})

describe('信息源注册表', () => {
  it('每个信息源都有唯一名称', () => {
    const names = ALL_SOURCES.map((s) => s.name)
    assert.equal(new Set(names).size, names.length)
  })

  it('每个信息源都声明了主页与区域', () => {
    for (const source of ALL_SOURCES) {
      assert.match(source.homepage, /^https?:\/\//, `${source.name} 缺少主页`)
      assert.ok(['domestic', 'overseas'].includes(source.region), `${source.name} 区域非法`)
    }
  })
})

describe('readSupabaseConfig', () => {
  it('缺少任一变量时返回 null，触发 dry-run', () => {
    assert.equal(readSupabaseConfig({}), null)
    assert.equal(readSupabaseConfig({ SUPABASE_URL: 'https://x.supabase.co' }), null)
    assert.equal(readSupabaseConfig({ SUPABASE_SERVICE_ROLE_KEY: 'k' }), null)
  })

  it('两个变量齐备时返回配置', () => {
    const config = readSupabaseConfig({
      SUPABASE_URL: 'https://x.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key',
    })
    assert.equal(config?.url, 'https://x.supabase.co')
  })

  it('允许回落到前端的 URL 变量', () => {
    const config = readSupabaseConfig({
      NEXT_PUBLIC_SUPABASE_URL: 'https://y.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'service-key',
    })
    assert.equal(config?.url, 'https://y.supabase.co')
  })

  it('不从 NEXT_PUBLIC_ 前缀读取写入密钥', () => {
    const config = readSupabaseConfig({
      SUPABASE_URL: 'https://x.supabase.co',
      NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: 'leaked-key',
    })
    assert.equal(config, null, 'service role key 不应从公开前缀变量读取')
  })
})
