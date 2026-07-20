import { createServerFn } from '@tanstack/react-start'
import { INTERVALS, type TimeInterval } from '#/data/ticker'
import {
  loadNews,
  loadSeries,
  loadTickerDetails,
  normalizeTicker,
  searchTickers,
} from '#/lib/massive.server'

function parseInterval(value: unknown): TimeInterval {
  if (typeof value === 'string' && (INTERVALS as string[]).includes(value)) {
    return value as TimeInterval
  }
  return '1M'
}

function parseTicker(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('ticker is required')
  }
  return normalizeTicker(value)
}

function parseDate(value: unknown): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  throw new Error('date must be YYYY-MM-DD')
}

function parseQuery(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value.trim().slice(0, 64)
}

export const getTickerSeries = createServerFn({ method: 'GET' })
  .validator((data: { ticker: string; interval?: TimeInterval }) => ({
    ticker: parseTicker(data?.ticker),
    interval: parseInterval(data?.interval),
  }))
  .handler(async ({ data }) => loadSeries(data.ticker, data.interval))

export const getTickerNews = createServerFn({ method: 'GET' })
  .validator((data: { ticker: string; date: string }) => ({
    ticker: parseTicker(data?.ticker),
    date: parseDate(data?.date),
  }))
  .handler(async ({ data }) => loadNews(data.ticker, data.date))

export const getTickerDetails = createServerFn({ method: 'GET' })
  .validator((data: { ticker: string }) => ({
    ticker: parseTicker(data?.ticker),
  }))
  .handler(async ({ data }) => loadTickerDetails(data.ticker))

export const searchTickerSymbols = createServerFn({ method: 'GET' })
  .validator((data: { query?: string }) => ({
    query: parseQuery(data?.query),
  }))
  .handler(async ({ data }) => searchTickers(data.query))
