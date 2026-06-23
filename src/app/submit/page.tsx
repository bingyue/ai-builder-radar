import { Metadata } from 'next'

export const metadata: Metadata = {
  title: '提交 AI 活动 - AIBuilderRadar',
  description: '发现了值得收录的 AI 活动？提交给 AIBuilderRadar，帮助更多 AI Builder 发现机会。',
}

export default function SubmitPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      <div className="text-center mb-10">
        <div className="text-5xl mb-4">📝</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">提交 AI 活动</h1>
        <p className="text-gray-500 max-w-md mx-auto">
          发现了值得关注的 AI 黑客松、创业比赛或开发者活动？
          提交给我们，一经收录即可让更多 AI Builder 看到。
        </p>
      </div>

      <form className="space-y-6 bg-white border border-gray-100 rounded-2xl p-8 shadow-sm">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">活动名称 *</label>
          <input
            type="text"
            placeholder="输入活动名称"
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">活动类型 *</label>
            <select className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400">
              <option>AI 黑客松</option>
              <option>AI 创业比赛</option>
              <option>AI 活动/大会</option>
              <option>AI 机会/加速器</option>
              <option>AI 项目案例</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">地区 *</label>
            <select className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400">
              <option>国内</option>
              <option>海外</option>
              <option>全球</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">报名截止时间 *</label>
            <input
              type="date"
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">活动开始时间 *</label>
            <input
              type="date"
              className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">报名链接 *</label>
          <input
            type="url"
            placeholder="https://..."
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">活动简介</label>
          <textarea
            rows={4}
            placeholder="简单介绍这个活动，包括主办方、赛题方向、适合人群、奖励等..."
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400 resize-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">你的联系方式（可选）</label>
          <input
            type="text"
            placeholder="微信号或邮箱（方便我们确认信息）"
            className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-violet-400"
          />
        </div>

        <button
          type="submit"
          className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
        >
          提交活动信息
        </button>

        <p className="text-xs text-gray-400 text-center">
          提交后，我们会在 24 小时内审核并决定是否收录。
          优质活动会附上越哥点评。
        </p>
      </form>
    </main>
  )
}
