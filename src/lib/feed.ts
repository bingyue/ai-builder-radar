import type { Event } from '@/types'
import { absoluteUrl, SITE } from './site'

/** XML 文本转义。RSS 正文里出现裸 & 或 < 会让订阅器直接解析失败。 */
export function escapeXml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function toRfc822(date: string): string {
  const parsed = new Date(date)
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString()
}

/** 一条活动在订阅器里应该一眼能看出「什么时候、在哪、什么时候截止」 */
function describeEvent(event: Event): string {
  const lines = [
    event.description,
    '',
    `📅 时间：${event.start_date}${event.end_date ? ` 至 ${event.end_date}` : ''}`,
    `⏰ 报名截止：${event.registration_deadline}`,
    `📍 地点：${event.is_online ? '线上' : event.location}`,
    event.prize ? `🏆 奖励：${event.prize}` : '',
    `⭐ 推荐指数：${'★'.repeat(event.recommendation_score)}`,
    event.editor_note ? `\n越哥点评：${event.editor_note}` : '',
  ]
  return lines.filter((line) => line !== '').join('\n')
}

export function buildRssFeed(events: Event[], now: Date = new Date()): string {
  const items = events
    .map((event) => {
      const link = absoluteUrl(`/events/${event.slug}`)
      return `    <item>
      <title>${escapeXml(event.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${toRfc822(event.created_at)}</pubDate>
      <category>${escapeXml(event.category)}</category>
      <description>${escapeXml(describeEvent(event))}</description>
    </item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE.title)}</title>
    <link>${escapeXml(SITE.url)}</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>${SITE.locale}</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <atom:link href="${escapeXml(absoluteUrl('/feed.xml'))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`
}
