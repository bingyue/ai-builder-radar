'use client'

import EventExplorer from '@/components/EventExplorer'
import { useFavorites } from '@/lib/favorites'
import type { Event } from '@/types'

/**
 * 收藏页的客户端部分。
 * 从全量活动里挑出本机收藏的，再交给通用的筛选组件展示。
 */
export default function FavoritesList({ events }: { events: Event[] }) {
  const { slugs } = useFavorites()

  const favorited = events.filter((event) => slugs.includes(event.slug))

  return <EventExplorer events={favorited} favoritesOnly />
}
