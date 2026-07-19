/** 站点级常量。集中一处，避免 sitemap / RSS / 结构化数据各写各的地址。 */

export const SITE = {
  name: 'AIBuilderRadar',
  title: 'AIBuilderRadar · AI 活动与创业机会雷达',
  description:
    '面向 AI Builder、独立开发者和 AI 创业者的全球 AI 黑客松、创业比赛、开发者活动与项目机会导航平台。',
  /** 生产地址通过环境变量覆盖，本地开发回落到 localhost */
  url: (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  locale: 'zh-CN',
} as const

export function absoluteUrl(path: string): string {
  return `${SITE.url}${path.startsWith('/') ? path : `/${path}`}`
}
