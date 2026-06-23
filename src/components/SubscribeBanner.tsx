'use client'

import Link from 'next/link'

export default function SubscribeBanner() {
  return (
    <div className="bg-gradient-to-r from-violet-600 to-indigo-600 rounded-2xl p-8 text-white">
      <div className="max-w-2xl mx-auto text-center">
        <div className="text-4xl mb-3">📡</div>
        <h2 className="text-2xl font-bold mb-2">不错过任何 AI 机会</h2>
        <p className="text-violet-200 mb-6 text-sm leading-relaxed">
          每周精选5个值得关注的 AI 黑客松、创业比赛、开发者活动。
          <br />
          加入 AI Builder 社群，与 1000+ AI 创业者、独立开发者、学生一起成长。
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/subscribe"
            className="bg-white text-violet-700 hover:bg-violet-50 font-semibold px-6 py-3 rounded-xl transition-colors text-sm"
          >
            🔔 订阅机会周报（免费）
          </Link>
          <a
            href="#"
            className="bg-white/20 hover:bg-white/30 text-white font-semibold px-6 py-3 rounded-xl transition-colors text-sm border border-white/30"
          >
            💬 加入 AI Builder 社群
          </a>
        </div>
        <p className="text-violet-300 text-xs mt-4">已有 3,200+ AI Builder 订阅 · 随时退订</p>
      </div>
    </div>
  )
}
