'use client'

import { useCallback, useSyncExternalStore } from 'react'

/**
 * 本机收藏。
 *
 * 刻意不做账号体系：MVP 阶段引入登录会挡住绝大多数只想看一眼活动的用户，
 * localStorage 足够覆盖「先存下、周末再看」这个真实场景。
 * 代价是不跨设备同步，等有了账号体系再迁移。
 *
 * 用 useSyncExternalStore 而不是 useEffect + setState：
 * localStorage 本身就是一个外部可变数据源，这个 hook 正是为它设计的，
 * 顺带解决了服务端渲染的快照问题。
 */
const STORAGE_KEY = 'abr:favorites'
/** 同一标签页内多个组件之间同步（storage 事件只在跨标签页触发） */
const CHANGE_EVENT = 'abr:favorites-change'

const EMPTY: string[] = []

/**
 * getSnapshot 必须返回稳定引用，否则 React 会认为状态一直在变而无限重渲染。
 * 这里缓存上一次的原始字符串与解析结果，只有内容真的变了才生成新数组。
 */
let cachedRaw: string | null = null
let cachedValue: string[] = EMPTY

function parse(raw: string | null): string[] {
  if (!raw) return EMPTY
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : EMPTY
  } catch {
    // 存储被写坏时降级为「没有收藏」，不要让页面崩掉
    return EMPTY
  }
}

function getSnapshot(): string[] {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    // 隐私模式下访问 localStorage 会抛异常
    return EMPTY
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedValue = parse(raw)
  }
  return cachedValue
}

/** 服务端没有 localStorage，统一按「无收藏」渲染，避免 hydration 不一致 */
function getServerSnapshot(): string[] {
  return EMPTY
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function write(slugs: string[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slugs))
  } catch {
    // 存储写满或被禁用时静默失败，收藏是增强功能而非核心路径
    return
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT))
}

export function useFavorites() {
  const slugs = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const toggle = useCallback((slug: string) => {
    const current = getSnapshot()
    write(current.includes(slug) ? current.filter((s) => s !== slug) : [slug, ...current])
  }, [])

  const has = useCallback((slug: string) => slugs.includes(slug), [slugs])

  return { slugs, has, toggle }
}
