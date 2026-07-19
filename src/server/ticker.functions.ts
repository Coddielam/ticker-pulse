import { createServerFn } from '@tanstack/react-start'
import { INTERVALS, type TimeInterval } from '#/data/ticker'
import { loadNews, loadSeries } from '#/lib/massive.server'

function parseInterval(value: unknown): TimeInterval {
  if (typeof value === 'string' && (INTERVALS as string[]).includes(value)) {
    return value as TimeInterval
  }
  return '1M'
}

function parseDate(value: unknown): string | null {
  if (value == null || value === '') return null
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  return null
}

export const getTickerSeries = createServerFn({ method: 'GET' })
  .validator((data: { interval?: TimeInterval }) => ({
    interval: parseInterval(data?.interval),
  }))
  .handler(async ({ data }) => loadSeries(data.interval))

export const getTickerNews = createServerFn({ method: 'GET' })
  .validator((data: { date?: string | null }) => ({
    date: parseDate(data?.date),
  }))
  .handler(async ({ data }) => loadNews(data.date))
