import type { Event } from '@/types'
import { absoluteUrl, SITE } from './site'

/**
 * schema.org/Event 结构化数据。
 *
 * 这是活动类内容最直接的 SEO 抓手：Google 会把带 Event 标记的页面
 * 渲染成带日期和地点的富媒体结果，点击率明显高于普通蓝链。
 */
export function eventJsonLd(event: Event): Record<string, unknown> {
  const url = absoluteUrl(`/events/${event.slug}`)

  const location = event.is_online
    ? {
        '@type': 'VirtualLocation',
        url: event.registration_url,
      }
    : {
        '@type': 'Place',
        name: event.location,
        address: event.location,
      }

  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.description,
    url,
    // schema.org 要求 ISO 8601；数据库里存的是日期，补全为当天零点
    startDate: event.start_date,
    ...(event.end_date ? { endDate: event.end_date } : {}),
    eventAttendanceMode: event.is_online
      ? 'https://schema.org/OnlineEventAttendanceMode'
      : 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus:
      event.status === 'ended'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    location,
    organizer: {
      '@type': 'Organization',
      name: event.organizer,
    },
    ...(event.prize
      ? {
          offers: {
            '@type': 'Offer',
            description: event.prize,
            url: event.registration_url,
            availability: 'https://schema.org/InStock',
            validThrough: event.registration_deadline,
          },
        }
      : {}),
    inLanguage: SITE.locale,
    keywords: event.tags.join(', '),
  }
}

/** 面包屑结构化数据，让搜索结果显示层级而不是裸 URL */
export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}
