import Link from 'next/link'
import EventCard from '@/components/EventCard'
import SubscribeBanner from '@/components/SubscribeBanner'
import { CATEGORIES } from '@/types'
import { getEvents, getExpiringSoon } from '@/lib/data'

export default function HomePage() {
  const featuredEvents = getEvents({ featured: true, limit: 4 })
  const latestEvents = getEvents({ limit: 6 })
  const expiringSoon = getExpiringSoon()
  const domesticEvents = getEvents({ region: 'domestic', limit: 4 })
  const overseasEvents = getEvents({ region: 'overseas', limit: 4 })

  return (
    <main>
      {/* Hero */}
      <section className="bg-gradient-to-b from-gray-50 to-white pt-16 pb-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-violet-50 border border-violet-100 rounded-full px-4 py-1.5 text-sm text-violet-700 mb-6">
            <span className="w-2 h-2 bg-violet-500 rounded-full animate-pulse"></span>
            持续追踪全球 AI 创业机会 · 每周更新
          </div>
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4 leading-tight">
            AI Builder 的<br />
            <span className="text-violet-600">创业机会导航站</span>
          </h1>
          <p className="text-lg text-gray-500 mb-8 max-w-2xl mx-auto leading-relaxed">
            追踪全球 AI 黑客松、创业大赛、开发者活动与投资机会。
            <br className="hidden sm:block" />
            帮你发现适合自己的 AI 创业机会，不再错过每一个重要节点。
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center mb-10">
            <Link
              href="/hackathon"
              className="bg-violet-600 hover:bg-violet-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
            >
              ⚡ 浏览 AI 黑客松
            </Link>
            <Link
              href="/subscribe"
              className="bg-white hover:bg-gray-50 text-gray-700 font-semibold px-6 py-3 rounded-xl border border-gray-200 transition-colors"
            >
              🔔 订阅机会周报
            </Link>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap justify-center gap-8 text-center">
            {[
              { num: '50+', label: '活动收录' },
              { num: '10+', label: '平台来源' },
              { num: '每周', label: '持续更新' },
              { num: '免费', label: '完全免费' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-2xl font-bold text-gray-900">{stat.num}</div>
                <div className="text-sm text-gray-500">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-16 pb-16">
        {/* Category Cards */}
        <section>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/${cat.id === 'hackathon' ? 'hackathon' : cat.id === 'startup_competition' ? 'startup' : cat.id === 'conference' ? 'calendar' : cat.id === 'opportunity' ? 'opportunity' : 'cases'}`}
                className="group p-4 bg-white border border-gray-100 rounded-xl hover:border-violet-200 hover:shadow-sm transition-all text-center"
              >
                <div className="text-3xl mb-2">{cat.icon}</div>
                <div className="text-sm font-semibold text-gray-900 group-hover:text-violet-600 transition-colors mb-1">
                  {cat.label}
                </div>
                <div className="text-xs text-gray-400 line-clamp-2 hidden sm:block">{cat.description}</div>
              </Link>
            ))}
          </div>
        </section>

        {/* Expiring Soon Alert */}
        {expiringSoon.length > 0 && (
          <section>
            <div className="bg-orange-50 border border-orange-100 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-xl">⚡</span>
                <h2 className="text-lg font-bold text-orange-800">即将截止报名</h2>
                <span className="text-xs bg-orange-500 text-white px-2 py-0.5 rounded-full animate-pulse">
                  {expiringSoon.length} 个
                </span>
              </div>
              <div className="space-y-1">
                {expiringSoon.map((event) => (
                  <EventCard key={event.id} event={event} variant="compact" />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Events */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">🌟 编辑推荐</h2>
              <p className="text-gray-500 text-sm mt-1">越哥精选，值得优先关注的 AI 机会</p>
            </div>
            <Link href="/hackathon" className="text-violet-600 hover:text-violet-700 text-sm font-medium">
              查看更多 →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featuredEvents.map((event) => (
              <EventCard key={event.id} event={event} variant="featured" />
            ))}
          </div>
        </section>

        {/* Domestic + Overseas Split */}
        <section>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Domestic */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">🇨🇳 国内活动</h2>
                <Link href="/hackathon?region=domestic" className="text-violet-600 text-sm font-medium">
                  更多 →
                </Link>
              </div>
              <div className="space-y-3">
                {domesticEvents.map((event) => (
                  <EventCard key={event.id} event={event} variant="compact" />
                ))}
              </div>
            </div>

            {/* Overseas */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">🌍 海外活动</h2>
                <Link href="/hackathon?region=overseas" className="text-violet-600 text-sm font-medium">
                  更多 →
                </Link>
              </div>
              <div className="space-y-3">
                {overseasEvents.map((event) => (
                  <EventCard key={event.id} event={event} variant="compact" />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Latest Events Grid */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">🆕 最新收录</h2>
              <p className="text-gray-500 text-sm mt-1">近期新增的 AI 活动与机会</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {latestEvents.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        </section>

        {/* How to Use */}
        <section className="bg-gray-50 rounded-2xl p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">适合你的机会在哪里？</h2>
          <p className="text-gray-500 text-center mb-8 text-sm">不同人群，不同策略</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: '🎓',
                title: '学生',
                desc: '找有认证、有奖金、有简历价值的 AI 黑客松',
                link: '/hackathon',
                cta: '看学生友好活动',
              },
              {
                icon: '💻',
                title: '独立开发者',
                desc: '找有奖金、能展示作品、有曝光机会的比赛',
                link: '/hackathon',
                cta: '找开发者机会',
              },
              {
                icon: '🚀',
                title: '创业者',
                desc: '找创业大赛、加速器、Demo Day、投资人活动',
                link: '/startup',
                cta: '看创业机会',
              },
              {
                icon: '🏢',
                title: '企业团队',
                desc: '找 AI 落地案例、产业活动、合作伙伴',
                link: '/cases',
                cta: '看项目案例',
              },
            ].map((item) => (
              <Link
                key={item.title}
                href={item.link}
                className="bg-white rounded-xl p-5 hover:shadow-sm transition-shadow group border border-gray-100"
              >
                <div className="text-3xl mb-3">{item.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2 group-hover:text-violet-600 transition-colors">
                  {item.title}
                </h3>
                <p className="text-xs text-gray-500 mb-3 leading-relaxed">{item.desc}</p>
                <span className="text-xs text-violet-600 font-medium">
                  {item.cta} →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Subscribe Banner */}
        <SubscribeBanner />
      </div>
    </main>
  )
}
