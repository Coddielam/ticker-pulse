import type { NewsItem, PricePoint, TimeInterval } from '#/data/ticker'
import {
  getChange as mockChange,
  getNewsForDate as mockNewsForDate,
  getPriceSeries as mockPriceSeries,
  TICKER,
} from '#/data/ticker'

const MASSIVE_BASE = 'https://api.massive.com'
const CACHE_TTL_MS = 5 * 60 * 1000
/** Stocks Basic history cap. */
const MAX_HISTORY_DAYS = 730

type CacheEntry<T> = { expiresAt: number; value: T }

const cache = new Map<string, CacheEntry<unknown>>()

function getCached<T>(key: string): T | null {
  const hit = cache.get(key)
  if (!hit) return null
  if (Date.now() > hit.expiresAt) {
    cache.delete(key)
    return null
  }
  return hit.value as T
}

function setCache<T>(key: string, value: T): T {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
  return value
}

export type DataSource = 'massive' | 'mock'

export type SeriesResult = {
  source: DataSource
  series: PricePoint[]
  change: { absolute: number; percent: number }
  warning?: string
}

export type NewsResult = {
  source: DataSource
  items: NewsItem[]
  focusedDate: string | null
  isFallback: boolean
  warning?: string
}

type AggBar = {
  c: number
  t: number
  v?: number
}

type MassiveNewsArticle = {
  id: string
  title: string
  description?: string
  published_utc: string
  publisher?: { name?: string }
  insights?: Array<{ ticker?: string; sentiment?: string }>
}

function getApiKey(): string | undefined {
  return process.env.MASSIVE_API_KEY?.trim() || process.env.POLYGON_API_KEY?.trim()
}

function hasApiKey(): boolean {
  return Boolean(getApiKey())
}

function formatDay(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function formatLabel(d: Date, interval: TimeInterval): string {
  if (interval === '1D') {
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'America/New_York',
    })
  }
  if (interval === '1W' || interval === '1M') {
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'America/New_York',
    })
  }
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'America/New_York',
  })
}

function intervalRange(interval: TimeInterval): {
  multiplier: number
  timespan: 'minute' | 'hour' | 'day' | 'week'
  from: string
  to: string
} {
  const toDate = new Date()
  const fromDate = new Date(toDate)

  switch (interval) {
    case '1D':
      fromDate.setUTCDate(fromDate.getUTCDate() - 3)
      return {
        multiplier: 5,
        timespan: 'minute',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
    case '1W':
      fromDate.setUTCDate(fromDate.getUTCDate() - 7)
      return {
        multiplier: 1,
        timespan: 'hour',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
    case '1M':
      fromDate.setUTCDate(fromDate.getUTCDate() - 31)
      return {
        multiplier: 1,
        timespan: 'day',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
    case '3M':
      fromDate.setUTCDate(fromDate.getUTCDate() - 93)
      return {
        multiplier: 1,
        timespan: 'day',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
    case '1Y':
      fromDate.setUTCDate(fromDate.getUTCDate() - 365)
      return {
        multiplier: 1,
        timespan: 'day',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
    case 'ALL':
    default:
      fromDate.setUTCDate(fromDate.getUTCDate() - MAX_HISTORY_DAYS)
      return {
        multiplier: 1,
        timespan: 'week',
        from: formatDay(fromDate),
        to: formatDay(toDate),
      }
  }
}

function computeChange(series: PricePoint[]): {
  absolute: number
  percent: number
} {
  if (series.length < 2) return { absolute: 0, percent: 0 }
  const first = series[0]!.price
  const last = series[series.length - 1]!.price
  const absolute = Number((last - first).toFixed(2))
  const percent = Number((((last - first) / first) * 100).toFixed(2))
  return { absolute, percent }
}

function mapBars(bars: AggBar[], interval: TimeInterval): PricePoint[] {
  return bars.map((bar) => {
    const d = new Date(bar.t)
    return {
      date: formatDay(d),
      label: formatLabel(d, interval),
      price: Number(bar.c.toFixed(2)),
      volume: Math.round(bar.v ?? 0),
    }
  })
}

function mapSentiment(
  value: string | undefined,
): NewsItem['sentiment'] {
  const normalized = (value ?? '').toLowerCase()
  if (normalized === 'positive' || normalized === 'bullish') return 'bullish'
  if (normalized === 'negative' || normalized === 'bearish') return 'bearish'
  return 'neutral'
}

function mapArticles(articles: MassiveNewsArticle[]): NewsItem[] {
  return articles.map((article) => {
    const insight =
      article.insights?.find((item) => item.ticker === TICKER.symbol) ??
      article.insights?.[0]

    return {
      id: article.id,
      date: article.published_utc.slice(0, 10),
      headline: article.title,
      summary: article.description?.trim() || 'No summary provided.',
      source: article.publisher?.name?.trim() || 'Massive News',
      sentiment: mapSentiment(insight?.sentiment),
    }
  })
}

async function massiveFetch<T>(path: string, params: Record<string, string>): Promise<T> {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error('MASSIVE_API_KEY is not configured')
  }

  const url = new URL(path, MASSIVE_BASE)
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value)
  }
  url.searchParams.set('apiKey', apiKey)

  const response = await fetch(url)
  if (!response.ok) {
    const body = await response.text()
    throw new Error(`Massive API ${response.status}: ${body.slice(0, 200)}`)
  }

  return (await response.json()) as T
}

async function fetchMassiveSeries(interval: TimeInterval): Promise<PricePoint[]> {
  const cacheKey = `series:${TICKER.symbol}:${interval}`
  const cached = getCached<PricePoint[]>(cacheKey)
  if (cached) return cached

  const range = intervalRange(interval)
  const payload = await massiveFetch<{ results?: AggBar[] }>(
    `/v2/aggs/ticker/${TICKER.symbol}/range/${range.multiplier}/${range.timespan}/${range.from}/${range.to}`,
    {
      adjusted: 'true',
      sort: 'asc',
      limit: '50000',
    },
  )

  const bars = payload.results ?? []
  if (bars.length === 0) {
    throw new Error(`No aggregate bars returned for ${TICKER.symbol} (${interval})`)
  }

  // For 1D, keep the most recent trading session only.
  let selected = bars
  if (interval === '1D') {
    const lastDay = formatDay(new Date(bars[bars.length - 1]!.t))
    selected = bars.filter((bar) => formatDay(new Date(bar.t)) === lastDay)
  }

  return setCache(cacheKey, mapBars(selected, interval))
}

async function fetchMassiveNews(date: string | null): Promise<{
  items: NewsItem[]
  focusedDate: string | null
  isFallback: boolean
}> {
  const cacheKey = date ? `news:${TICKER.symbol}:${date}` : `news:${TICKER.symbol}:latest`
  const cached = getCached<{
    items: NewsItem[]
    focusedDate: string | null
    isFallback: boolean
  }>(cacheKey)
  if (cached) return cached

  const params: Record<string, string> = {
    ticker: TICKER.symbol,
    order: 'desc',
    sort: 'published_utc',
    limit: date ? '25' : '10',
  }

  if (date) {
    params['published_utc.lte'] = `${date}T23:59:59Z`
  }

  const payload = await massiveFetch<{ results?: MassiveNewsArticle[] }>(
    '/v2/reference/news',
    params,
  )

  const mapped = mapArticles(payload.results ?? [])

  if (!date) {
    return setCache(cacheKey, {
      items: mapped.slice(0, 3),
      focusedDate: mapped[0]?.date ?? null,
      isFallback: true,
    })
  }

  const exact = mapped.filter((item) => item.date === date)
  if (exact.length > 0) {
    return setCache(cacheKey, {
      items: exact.slice(0, 5),
      focusedDate: date,
      isFallback: false,
    })
  }

  if (mapped.length > 0) {
    const nearestDate = mapped[0]!.date
    return setCache(cacheKey, {
      items: mapped.filter((item) => item.date === nearestDate).slice(0, 5),
      focusedDate: nearestDate,
      isFallback: true,
    })
  }

  return setCache(cacheKey, {
    items: [],
    focusedDate: date,
    isFallback: true,
  })
}

export async function loadSeries(interval: TimeInterval): Promise<SeriesResult> {
  if (!hasApiKey()) {
    const series = mockPriceSeries(interval)
    return {
      source: 'mock',
      series,
      change: mockChange(interval),
      warning:
        'MASSIVE_API_KEY is not set. Showing mock data. Add the key to .env to use Massive Stocks Basic.',
    }
  }

  try {
    const series = await fetchMassiveSeries(interval)
    return {
      source: 'massive',
      series,
      change: computeChange(series),
    }
  } catch (error) {
    const series = mockPriceSeries(interval)
    return {
      source: 'mock',
      series,
      change: mockChange(interval),
      warning:
        error instanceof Error
          ? `Massive price fetch failed (${error.message}). Showing mock data.`
          : 'Massive price fetch failed. Showing mock data.',
    }
  }
}

export async function loadNews(date: string | null): Promise<NewsResult> {
  if (!hasApiKey()) {
    const news = mockNewsForDate(date)
    return {
      source: 'mock',
      ...news,
      warning:
        'MASSIVE_API_KEY is not set. Showing mock news. Add the key to .env to use Massive Stocks Basic.',
    }
  }

  try {
    const news = await fetchMassiveNews(date)
    return { source: 'massive', ...news }
  } catch (error) {
    const news = mockNewsForDate(date)
    return {
      source: 'mock',
      ...news,
      warning:
        error instanceof Error
          ? `Massive news fetch failed (${error.message}). Showing mock news.`
          : 'Massive news fetch failed. Showing mock news.',
    }
  }
}
