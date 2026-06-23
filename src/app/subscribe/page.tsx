import { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: '订阅 AI 机会周报 - AIBuilderRadar',
  description: '每周精选5个值得关注的 AI 黑客松、创业比赛、开发者活动。加入 AI Builder 社群，与 1000+ 开发者一起成长。',
}

const channels = [
  {
    icon: '📱',
    title: '微信公众号',
    subtitle: '搜索「AIBuilderRadar」',
    desc: '每周推送 AI 机会周报，活动截止提醒，越哥点评与选题分析',
    cta: '扫码关注',
    color: 'bg-green-50 border-green-100',
    ctaColor: 'bg-green-600 hover:bg-green-700 text-white',
  },
  {
    icon: '💬',
    title: 'AI Builder 社群',
    subtitle: '微信群 · 3200+ 成员',
    desc: '与独立开发者、AI 创业者、学生一起交流，实时分享 AI 机会、项目经验和工具资源',
    cta: '申请加入',
    color: 'bg-violet-50 border-violet-100',
    ctaColor: 'bg-violet-600 hover:bg-violet-700 text-white',
  },
  {
    icon: '📋',
    title: '飞书活动表格',
    subtitle: '实时更新的在线表格',
    desc: '所有活动结构化整理，支持按时间、类型、地区、适合人群筛选，适合批量查看',
    cta: '查看表格',
    color: 'bg-blue-50 border-blue-100',
    ctaColor: 'bg-blue-600 hover:bg-blue-700 text-white',
  },
  {
    icon: '📧',
    title: '邮件订阅',
    subtitle: '每周一封，精华版',
    desc: '每周精选5个 AI 机会 + 越哥点评，适合不常看手机的同学',
    cta: '订阅邮件',
    color: 'bg-amber-50 border-amber-100',
    ctaColor: 'bg-amber-600 hover:bg-amber-700 text-white',
  },
]

const services = [
  {
    icon: '🎯',
    title: 'AI 产品 0→1 训练营',
    desc: '从想法到产品，14天做出可演示的 AI 应用。适合没有开发基础的创业者和转型从业者。',
    tag: '热门',
    tagColor: 'bg-red-500',
  },
  {
    icon: '🏆',
    title: 'AI 黑客松项目陪跑',
    desc: '报了比赛但不知道做什么？越哥带队，从选题、技术选型到 Demo 展示全程陪跑。',
    tag: '限额',
    tagColor: 'bg-orange-500',
  },
  {
    icon: '📄',
    title: 'AI 创业 BP 辅导',
    desc: '想参加创业比赛或融资，但不会写 BP？1v1 辅导，针对 AI 项目的商业计划书写作。',
    tag: '1v1',
    tagColor: 'bg-violet-500',
  },
  {
    icon: '⚡',
    title: 'Cursor/Dify/Coze 快速上手',
    desc: '专为非开发者设计的 AI 工具课程，学完就能做出 AI 应用，参加黑客松不再只是打酱油。',
    tag: '新课',
    tagColor: 'bg-green-500',
  },
]

export default function SubscribePage() {
  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="text-5xl mb-4">📡</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">加入 AI Builder 社区</h1>
        <p className="text-gray-500 max-w-lg mx-auto leading-relaxed">
          每周精选 AI 黑客松、创业比赛、开发者活动和机会资源。
          <br />
          不再错过值得参加的 AI 机会。
        </p>
      </div>

      {/* Subscribe Channels */}
      <section className="mb-16">
        <h2 className="text-xl font-bold text-gray-900 mb-6">选择订阅方式</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {channels.map((ch) => (
            <div key={ch.title} className={`border rounded-xl p-6 ${ch.color}`}>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-2xl">{ch.icon}</span>
                    <h3 className="font-bold text-gray-900">{ch.title}</h3>
                  </div>
                  <p className="text-xs text-gray-500">{ch.subtitle}</p>
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-4 leading-relaxed">{ch.desc}</p>
              <button className={`w-full py-2 px-4 rounded-lg text-sm font-medium transition-colors ${ch.ctaColor}`}>
                {ch.cta}
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Email Subscribe Form */}
      <section className="bg-gray-900 rounded-2xl p-8 text-white mb-16">
        <div className="max-w-md mx-auto text-center">
          <h2 className="text-xl font-bold mb-2">📧 邮件订阅 AI 机会周报</h2>
          <p className="text-gray-400 text-sm mb-6">每周一封，精选5个 AI 机会 + 越哥点评</p>
          <div className="flex gap-3">
            <input
              type="email"
              placeholder="输入你的邮箱地址"
              className="flex-1 bg-white/10 border border-white/20 rounded-lg px-4 py-3 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-violet-400"
            />
            <button className="bg-violet-600 hover:bg-violet-700 text-white font-medium px-5 py-3 rounded-lg text-sm transition-colors flex-shrink-0">
              订阅
            </button>
          </div>
          <p className="text-gray-500 text-xs mt-3">随时退订 · 不发垃圾邮件</p>
        </div>
      </section>

      {/* Services */}
      <section className="mb-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">想在 AI 比赛中拿到名次？</h2>
          <p className="text-gray-500 text-sm">我们提供一系列 AI Builder 成长服务</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services.map((svc) => (
            <div key={svc.title} className="bg-white border border-gray-100 rounded-xl p-6 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <span className="text-2xl">{svc.icon}</span>
                <span className={`text-xs text-white px-2 py-0.5 rounded-full ${svc.tagColor}`}>
                  {svc.tag}
                </span>
              </div>
              <h3 className="font-bold text-gray-900 mb-2">{svc.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed mb-4">{svc.desc}</p>
              <button className="text-sm text-violet-600 font-medium hover:text-violet-700">
                了解详情 →
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <div className="text-center">
        <Link
          href="/"
          className="text-sm text-gray-500 hover:text-gray-700"
        >
          ← 返回首页，继续浏览活动
        </Link>
      </div>
    </main>
  )
}
