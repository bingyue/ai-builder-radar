import { Event } from '@/types'

// 种子数据 - 示例活动（生产环境替换为 Supabase 查询）
export const SEED_EVENTS: Event[] = [
  {
    id: '1',
    title: 'OpenAI Hackathon 2026 Summer',
    slug: 'openai-hackathon-2026-summer',
    category: 'hackathon',
    region: 'overseas',
    audience: ['indie_dev', 'startup', 'student'],
    organizer: 'OpenAI',
    description:
      'OpenAI 官方主办的 AI 应用黑客松，聚焦 GPT-4o、Assistants API、函数调用等最新能力，全球开发者均可参加，线上赛制，奖金丰厚。',
    content: `## 活动介绍\n\nOpenAI 官方 Hackathon 是全球最具影响力的 AI 黑客松之一，历届参赛项目中诞生了多个成功的 AI 创业公司。\n\n## 赛题方向\n\n- AI Agent 自动化工作流\n- 多模态应用（图片+语音+文本）\n- 垂直行业 AI 解决方案\n- 开发者工具\n\n## 参赛流程\n\n1. 报名组队（1-4人）\n2. 48小时开发\n3. 提交 Demo 视频\n4. 评委评审\n5. 公布获奖`,
    location: '线上',
    is_online: true,
    start_date: '2026-07-15',
    end_date: '2026-07-17',
    registration_deadline: '2026-07-10',
    registration_url: 'https://openai.com/hackathon',
    prize: '一等奖 $50,000 + OpenAI API Credits',
    resources: 'OpenAI API 免费额度、技术导师支持、OpenAI 团队答疑',
    difficulty: 'intermediate',
    tags: ['OpenAI', 'GPT-4o', 'Agent', '线上', '海外'],
    recommendation_score: 5,
    editor_note:
      'OpenAI 官方背书，曝光度极高。即使拿不到名次，作品展示价值很大。建议独立开发者/创业团队重点关注，适合做 Agent 或垂直行业应用方向。',
    featured: true,
    status: 'upcoming',
    created_at: '2026-06-20T00:00:00Z',
    updated_at: '2026-06-20T00:00:00Z',
  },
  {
    id: '2',
    title: '2026 全国 AI 创业大赛（第三届）',
    slug: '2026-national-ai-startup-competition',
    category: 'startup_competition',
    region: 'domestic',
    audience: ['startup', 'student'],
    organizer: '中国信息通信研究院 & 工信部',
    description:
      '国家级 AI 创业比赛，设立 AI 基础技术、AI 行业应用、AI 硬件三大赛道，奖金总额超过 500 万元，优秀项目直接对接投资机构和产业资源。',
    location: '北京（决赛）',
    is_online: false,
    start_date: '2026-08-01',
    end_date: '2026-09-30',
    registration_deadline: '2026-07-20',
    registration_url: 'https://aicompetition.cn',
    prize: '总奖金 500 万元，一等奖 100 万元',
    resources: '政府资质认定、投资人对接、园区落地支持',
    difficulty: 'advanced',
    tags: ['国家级', '创业大赛', '投资人', '园区', '线下'],
    recommendation_score: 4,
    editor_note:
      '国家级背书，适合有正式产品的创业团队。拿到名次在融资BP里很加分。门槛较高，建议已有 MVP 的团队参加。学生团队也可以报名，学生组有单独赛道。',
    featured: true,
    status: 'upcoming',
    created_at: '2026-06-18T00:00:00Z',
    updated_at: '2026-06-18T00:00:00Z',
  },
  {
    id: '3',
    title: 'Dify Hackathon Vol.3 - AI Workflow 挑战赛',
    slug: 'dify-hackathon-vol3',
    category: 'hackathon',
    region: 'global',
    audience: ['indie_dev', 'student', 'all'],
    organizer: 'Dify.AI',
    description:
      'Dify 主办的 AI Workflow 开发者挑战赛，基于 Dify 平台构建 AI 应用，无需复杂编程基础，适合初学者和独立开发者，线上参赛。',
    location: '线上（全球）',
    is_online: true,
    start_date: '2026-07-01',
    end_date: '2026-07-14',
    registration_deadline: '2026-06-28',
    registration_url: 'https://dify.ai/hackathon',
    prize: '一等奖 $10,000 + Dify 企业版授权',
    resources: 'Dify Pro 账户、技术支持、社区曝光',
    difficulty: 'beginner',
    tags: ['Dify', 'Workflow', 'No-code', '新手友好', '全球'],
    recommendation_score: 4,
    editor_note:
      '新手特别推荐！不需要写太多代码，用 Dify 拖拉拽就能做出 AI 应用。适合刚入门 AI 的同学练手，同时也能积累作品。Dify 社区活跃，曝光机会好。',
    featured: true,
    status: 'upcoming',
    created_at: '2026-06-22T00:00:00Z',
    updated_at: '2026-06-22T00:00:00Z',
  },
  {
    id: '4',
    title: 'Y Combinator S26 申请季',
    slug: 'ycombinator-s26-application',
    category: 'opportunity',
    region: 'overseas',
    audience: ['startup'],
    organizer: 'Y Combinator',
    description:
      'YC 2026 夏季批次开放申请，接受全球早期创业团队，提供 $500K 投资、硅谷导师、Demo Day 机会，是全球最顶级的创业加速器。',
    location: '旧金山（线下为主）',
    is_online: false,
    start_date: '2026-07-01',
    end_date: '2026-09-30',
    registration_deadline: '2026-07-01',
    registration_url: 'https://ycombinator.com/apply',
    prize: '$500K 投资（7% 股权）',
    resources: '硅谷网络、YC 校友资源、Demo Day 投资人对接',
    difficulty: 'advanced',
    tags: ['YC', '加速器', '投资', '硅谷', '高门槛'],
    recommendation_score: 5,
    editor_note:
      '全球最顶级加速器，成功率低但价值极高。建议有 AI 产品、有数据、有团队的创业者申请。中国团队成功案例有，但需要认真准备申请材料。',
    featured: false,
    status: 'upcoming',
    created_at: '2026-06-15T00:00:00Z',
    updated_at: '2026-06-15T00:00:00Z',
  },
  {
    id: '5',
    title: 'AI Builder 深圳线下沙龙 Vol.8',
    slug: 'ai-builder-shenzhen-salon-vol8',
    category: 'conference',
    region: 'domestic',
    audience: ['indie_dev', 'startup', 'student'],
    organizer: 'AI Builder 社区',
    description:
      '深圳 AI 独立开发者线下交流活动，每月一期，分享 AI 产品实战经验、独立开发者故事、工具使用技巧，现场可展示自己的 AI 项目。',
    location: '深圳·南山科技园',
    is_online: false,
    start_date: '2026-07-05',
    registration_deadline: '2026-07-04',
    registration_url: 'https://aibuilder.cn/shenzhen',
    resources: '人脉资源、项目展示机会、交流合作',
    difficulty: 'beginner',
    tags: ['线下', '深圳', '沙龙', '独立开发者', '免费'],
    recommendation_score: 3,
    editor_note:
      '适合在深圳的 AI Builder，认识同行的好机会。门槛低，免费参加，带上你的 demo 现场展示。规模适中，交流质量比大型会议好。',
    featured: false,
    status: 'upcoming',
    created_at: '2026-06-21T00:00:00Z',
    updated_at: '2026-06-21T00:00:00Z',
  },
  {
    id: '6',
    title: 'Hugging Face Agents Course + 结业黑客松',
    slug: 'huggingface-agents-course-hackathon',
    category: 'hackathon',
    region: 'overseas',
    audience: ['student', 'indie_dev'],
    organizer: 'Hugging Face',
    description:
      'Hugging Face 免费 AI Agent 课程配套黑客松，完成课程后参加结业比赛，用 smolagents 构建 AI Agent，证书+奖品，适合学生。',
    location: '线上',
    is_online: true,
    start_date: '2026-07-20',
    end_date: '2026-07-27',
    registration_deadline: '2026-07-18',
    registration_url: 'https://huggingface.co/learn/agents-course',
    prize: 'Hugging Face 周边、证书、社区曝光',
    resources: '免费课程资源、Hugging Face Pro 账户、社区支持',
    difficulty: 'beginner',
    tags: ['HuggingFace', 'Agent', '免费课程', '证书', '学生'],
    recommendation_score: 4,
    editor_note:
      '学生强烈推荐！先学课程再参赛，有系统性学习路径。Hugging Face 是 AI 开源社区最活跃的平台，拿到证书和作品对简历很有帮助。',
    featured: false,
    status: 'upcoming',
    created_at: '2026-06-19T00:00:00Z',
    updated_at: '2026-06-19T00:00:00Z',
  },
  {
    id: '7',
    title: 'Bolt.new 全球 AI 应用大赛',
    slug: 'bolt-new-global-ai-competition',
    category: 'hackathon',
    region: 'global',
    audience: ['indie_dev', 'startup', 'student', 'all'],
    organizer: 'StackBlitz (Bolt.new)',
    description:
      'Bolt.new 主办的全球 AI 全栈应用大赛，使用 Bolt.new 构建完整 Web 应用，从想法到上线只需几小时，不限赛道，奖金丰厚。',
    location: '线上（全球）',
    is_online: true,
    start_date: '2026-07-10',
    end_date: '2026-07-24',
    registration_deadline: '2026-07-09',
    registration_url: 'https://bolt.new/competition',
    prize: '总奖金 $100,000，一等奖 $25,000',
    resources: 'Bolt.new Pro 使用权、产品曝光机会',
    difficulty: 'beginner',
    tags: ['Bolt.new', 'AI编程', '全栈', '无代码', '全球'],
    recommendation_score: 5,
    editor_note:
      '2026年最值得参加的比赛之一！Bolt.new 让没有后端能力的人也能做出完整的 Web 应用。奖金池大、门槛低、参赛作品直接就是可用产品。非常适合独立开发者快速验证想法。',
    featured: true,
    status: 'upcoming',
    created_at: '2026-06-23T00:00:00Z',
    updated_at: '2026-06-23T00:00:00Z',
  },
  {
    id: '8',
    title: 'Monica AI 优秀应用案例：JobRight.ai',
    slug: 'case-jobright-ai',
    category: 'case_study',
    region: 'overseas',
    audience: ['indie_dev', 'startup'],
    organizer: 'AIBuilderRadar 编辑部',
    description:
      'JobRight.ai 是一个用 AI 帮助求职者匹配职位、优化简历、模拟面试的工具，由两名独立开发者创建，月收入超过 $80K，是 AI 工具商业化的典型案例。',
    location: '线上产品',
    is_online: true,
    start_date: '2026-06-01',
    registration_deadline: '2099-12-31',
    registration_url: 'https://jobright.ai',
    tags: ['求职', 'AI简历', '独立开发', '商业化', '案例'],
    recommendation_score: 5,
    editor_note:
      '典型的"小团队 AI 工具 + 精准用户"模式。核心启示：找一个高频痛点、AI 能显著提升体验、用户愿意付费的场景。求职是一个永恒的刚需市场。值得学习其产品设计和增长策略。',
    featured: false,
    status: 'ongoing',
    created_at: '2026-06-23T00:00:00Z',
    updated_at: '2026-06-23T00:00:00Z',
  },
]

export function getEvents(filters?: {
  category?: string
  region?: string
  featured?: boolean
  status?: string
  limit?: number
}) {
  let events = [...SEED_EVENTS]

  if (filters?.category) {
    events = events.filter((e) => e.category === filters.category)
  }
  if (filters?.region) {
    events = events.filter((e) => e.region === filters.region || e.region === 'global')
  }
  if (filters?.featured !== undefined) {
    events = events.filter((e) => e.featured === filters.featured)
  }
  if (filters?.status) {
    events = events.filter((e) => e.status === filters.status)
  }

  // 按推荐分数 + 创建时间排序
  events.sort((a, b) => {
    if (b.recommendation_score !== a.recommendation_score) {
      return b.recommendation_score - a.recommendation_score
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  if (filters?.limit) {
    events = events.slice(0, filters.limit)
  }

  return events
}

export function getEventBySlug(slug: string) {
  return SEED_EVENTS.find((e) => e.slug === slug)
}

export function getExpiringSoon() {
  const now = new Date()
  const sevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
  return SEED_EVENTS.filter((e) => {
    const deadline = new Date(e.registration_deadline)
    return deadline > now && deadline <= sevenDays && e.status !== 'ended'
  })
}
