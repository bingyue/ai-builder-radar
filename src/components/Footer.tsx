import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">📡</span>
              <span className="font-bold text-white text-lg">AIBuilderRadar</span>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">
              面向 AI Builder、独立开发者、AI 创业者的全球 AI 活动与创业机会导航站。
              持续追踪全球 AI 黑客松、创业比赛、开发者活动，帮你发现值得参加的 AI 机会。
            </p>
            <div className="flex items-center gap-3">
              <a
                href="https://weixin.qq.com"
                className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-full transition-colors"
              >
                💬 加入 AI Builder 社群
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm">核心栏目</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/hackathon" className="hover:text-white transition-colors">⚡ AI 黑客松</Link></li>
              <li><Link href="/startup" className="hover:text-white transition-colors">🚀 AI 创业比赛</Link></li>
              <li><Link href="/calendar" className="hover:text-white transition-colors">📅 活动日历</Link></li>
              <li><Link href="/opportunity" className="hover:text-white transition-colors">💎 AI 机会库</Link></li>
              <li><Link href="/cases" className="hover:text-white transition-colors">🏆 项目案例</Link></li>
            </ul>
          </div>

          {/* Subscribe */}
          <div>
            <h3 className="text-white font-semibold mb-4 text-sm">关注与订阅</h3>
            <ul className="space-y-2 text-sm">
              <li><Link href="/subscribe" className="hover:text-white transition-colors">🔔 机会周报订阅</Link></li>
              <li><a href="#" className="hover:text-white transition-colors">📱 微信公众号</a></li>
              <li><a href="#" className="hover:text-white transition-colors">👥 微信交流群</a></li>
              <li><a href="#" className="hover:text-white transition-colors">📋 飞书活动表</a></li>
              <li><Link href="/submit" className="hover:text-white transition-colors">📝 提交活动</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
          <p>© 2026 AIBuilderRadar. 持续追踪全球 AI 创业机会。</p>
          <p>
            由{' '}
            <a href="#" className="text-violet-400 hover:text-violet-300">
              越哥
            </a>{' '}
            出品 · 为 AI Builder 而建
          </p>
        </div>
      </div>
    </footer>
  )
}
