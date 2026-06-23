export type EventCategory =
  | 'hackathon'
  | 'startup_competition'
  | 'conference'
  | 'opportunity'
  | 'case_study'

export type EventRegion = 'domestic' | 'overseas' | 'global'

export type EventAudience =
  | 'student'
  | 'indie_dev'
  | 'startup'
  | 'enterprise'
  | 'all'

export interface Event {
  id: string
  title: string
  slug: string
  category: EventCategory
  region: EventRegion
  audience: EventAudience[]
  organizer: string
  description: string
  content?: string
  location: string
  is_online: boolean
  start_date: string
  end_date?: string
  registration_deadline: string
  registration_url: string
  prize?: string
  resources?: string
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  tags: string[]
  recommendation_score: number // 1-5
  editor_note?: string // 越哥点评
  featured: boolean
  status: 'upcoming' | 'ongoing' | 'ended'
  created_at: string
  updated_at: string
}

export interface CategoryMeta {
  id: EventCategory
  label: string
  icon: string
  description: string
  color: string
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'hackathon',
    label: 'AI 黑客松',
    icon: '⚡',
    description: '国内外 AI Hackathon、Agent比赛、开发者挑战赛',
    color: 'violet',
  },
  {
    id: 'startup_competition',
    label: 'AI 创业比赛',
    icon: '🚀',
    description: '创业大赛、Demo Day、创新奖项、加速器招募',
    color: 'blue',
  },
  {
    id: 'conference',
    label: 'AI 活动日历',
    icon: '📅',
    description: '线下沙龙、开发者大会、路演、创投活动',
    color: 'emerald',
  },
  {
    id: 'opportunity',
    label: 'AI 机会库',
    icon: '💎',
    description: '奖金、导师、投资人、资源、报名截止时间',
    color: 'amber',
  },
  {
    id: 'case_study',
    label: 'AI 项目案例',
    icon: '🏆',
    description: '优秀获奖项目、值得学习的 AI 产品、赛题拆解',
    color: 'rose',
  },
]

export const AUDIENCE_LABELS: Record<EventAudience, string> = {
  student: '学生',
  indie_dev: '独立开发者',
  startup: '创业者',
  enterprise: '企业团队',
  all: '所有人',
}
