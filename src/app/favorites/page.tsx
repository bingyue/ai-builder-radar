import type { Metadata } from 'next'
import FavoritesList from './FavoritesList'
import { getEvents } from '@/lib/data'

export const metadata: Metadata = {
  title: '我的收藏 - AIBuilderRadar',
  description: '你收藏的 AI 黑客松、创业比赛与开发者活动。收藏保存在本机浏览器，不需要登录。',
  // 每个人的收藏页内容都不一样，对搜索引擎没有价值
  robots: { index: false, follow: true },
}

export default function FavoritesPage() {
  // 收藏存在浏览器本地，服务端拿不到；这里把全量活动传下去，由客户端做交集
  const events = getEvents({ limit: 1000 })

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="text-center mb-10">
        <div className="text-5xl mb-4">⭐</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">我的收藏</h1>
        <p className="text-gray-500 max-w-xl mx-auto">
          收藏保存在这台设备的浏览器里，不需要登录，换设备不会同步。
        </p>
      </div>

      <FavoritesList events={events} />
    </main>
  )
}
