import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { formatDistanceToNow, format, isPast, isWithinInterval, subDays } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string) {
  return format(new Date(date), 'MM月dd日', { locale: zhCN })
}

export function formatFullDate(date: string) {
  return format(new Date(date), 'yyyy年MM月dd日', { locale: zhCN })
}

export function timeUntil(date: string) {
  return formatDistanceToNow(new Date(date), { locale: zhCN, addSuffix: true })
}

export function isExpiringSoon(deadline: string) {
  const date = new Date(deadline)
  const now = new Date()
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000)
  return !isPast(date) && date <= threeDaysLater
}

export function isExpired(deadline: string) {
  return isPast(new Date(deadline))
}

export function isNew(createdAt: string) {
  return isWithinInterval(new Date(createdAt), {
    start: subDays(new Date(), 7),
    end: new Date(),
  })
}

export function getScoreStars(score: number) {
  return '★'.repeat(score) + '☆'.repeat(5 - score)
}
