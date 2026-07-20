import type { NewsItem, PricePoint, TimeInterval, TickerMeta, TickerSearchHit } from '#/data/ticker'
import {
  getChange as mockChange,
  getNewsForDate as mockNewsForDate,
  getPriceSeries as mockPriceSeries,
  MOCK_TICKERS,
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
  focusedDate: string
  isFallback: boolean
  warning?: string
}

export type TickerDetailsResult = {
  source: DataSource
  meta: TickerMeta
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

type MassiveTickerRow = {
  ticker: string
  name: string
  market?: string
  primary_exchange?: string
  currency_name?: string
  active?: boolean
}

function getApiKey(): string | undefined {
  return process.env.MASSIVE_API_KEY?.trim() || process.env.POLYGON_API_KEY?.trim()
}

function hasApiKey(): boolean {
  return Boolean(getApiKey())
}

export function normalizeTicker(raw: string): string {
  return raw.trim().toUpperCase()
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

function exchangeLabel(mic?: string): string {
  switch ((mic ?? '').toUpperCase()) {
    case 'XNAS':
    case 'NASDAQ':
      return 'NASDAQ'
    case 'XNYS':
    case 'NYSE':
      return 'NYSE'
    case 'ARCX':
      return 'NYSE Arca'
    case 'BATS':
      return 'Cboe BZX'
    default:
      return mic?.toUpperCase() || 'US'
  }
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

function mapSentiment(value: string | undefined): NewsItem['sentiment'] {
  const normalized = (value ?? '').toLowerCase()
  if (normalized === 'positive' || normalized === 'bullish') return 'bullish'
  if (normalized === 'negative' || normalized === 'bearish') return 'bearish'
  return 'neutral'
}

function mapArticles(
  articles: MassiveNewsArticle[],
  ticker: string,
): NewsItem[] {
  return articles.map((article) => {
    const insight =
      article.insights?.find((item) => item.ticker === ticker) ??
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

async function massiveFetch<T>(
  path: string,
  params: Record<string, string> = {},
): Promise<T> {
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

async function fetchMassiveSeries(
  ticker: string,
  interval: TimeInterval,
): Promise<PricePoint[]> {
  const cacheKey = `series:${ticker}:${interval}`
  const cached = getCached<PricePoint[]>(cacheKey)
  if (cached) return cached

  const range = intervalRange(interval)
  const payload = await massiveFetch<{ results?: AggBar[] }>(
    `/v2/aggs/ticker/${encodeURIComponent(ticker)}/range/${range.multiplier}/${range.timespan}/${range.from}/${range.to}`,
    {
      adjusted: 'true',
      sort: 'asc',
      limit: '50000',
    },
  )

  const bars = payload.results ?? []
  if (bars.length === 0) {
    throw new Error(`No aggregate bars returned for ${ticker} (${interval})`)
  }

  let selected = bars
  if (interval === '1D') {
    const lastDay = formatDay(new Date(bars[bars.length - 1]!.t))
    selected = bars.filter((bar) => formatDay(new Date(bar.t)) === lastDay)
  }

  return setCache(cacheKey, mapBars(selected, interval))
}

async function fetchMassiveNews(
  ticker: string,
  date: string,
): Promise<{
  items: NewsItem[]
  focusedDate: string
  isFallback: boolean
}> {
  const cacheKey = `news:${ticker}:${date}`
  const cached = getCached<{
    items: NewsItem[]
    focusedDate: string
    isFallback: boolean
  }>(cacheKey)
  if (cached) return cached

  const payload = await massiveFetch<{ results?: MassiveNewsArticle[] }>(
    '/v2/reference/news',
    {
      ticker,
      order: 'desc',
      sort: 'published_utc',
      limit: '25',
      'published_utc.lte': `${date}T23:59:59Z`,
    },
  )

  const mapped = mapArticles(payload.results ?? [], ticker)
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

function mockSearch(query: string): TickerSearchHit[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return MOCK_TICKERS.filter(
    (item) =>
      item.symbol.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q),
  ).map((item) => ({
    ticker: item.symbol,
    name: item.name,
    market: 'stocks',
    primaryExchange: item.exchange,
    currency: item.currency,
  }))
}

export async function searchTickers(query: string): Promise<{
  source: DataSource
  results: TickerSearchHit[]
  warning?: string
}> {
  const trimmed = query.trim()
  if (!trimmed) {
    return { source: hasApiKey() ? 'massive' : 'mock', results: [] }
  }

  if (!hasApiKey()) {
    return {
      source: 'mock',
      results: mockSearch(trimmed),
      warning:
        'MASSIVE_API_KEY is not set. Showing a small mock ticker list.',
    }
  }

  const cacheKey = `search:${trimmed.toLowerCase()}`
  const cached = getCached<TickerSearchHit[]>(cacheKey)
  if (cached) {
    return { source: 'massive', results: cached }
  }

  try {
    const payload = await massiveFetch<{ results?: MassiveTickerRow[] }>(
      '/v3/reference/tickers',
      {
        search: trimmed,
        market: 'stocks',
        active: 'true',
        limit: '12',
        order: 'asc',
        sort: 'ticker',
      },
    )

    const results = (payload.results ?? []).map((row) => ({
      ticker: row.ticker,
      name: row.name,
      market: row.market ?? 'stocks',
      primaryExchange: exchangeLabel(row.primary_exchange),
      currency: (row.currency_name ?? 'usd').toUpperCase(),
    }))

    return { source: 'massive', results: setCache(cacheKey, results) }
  } catch (error) {
    return {
      source: 'mock',
      results: mockSearch(trimmed),
      warning:
        error instanceof Error
          ? `Massive search failed (${error.message}). Showing mock matches.`
          : 'Massive search failed. Showing mock matches.',
    }
  }
}

export async function loadTickerDetails(
  tickerInput: string,
): Promise<TickerDetailsResult> {
  const ticker = normalizeTicker(tickerInput)
  const fallbackMeta: TickerMeta = {
    symbol: ticker,
    name: `${ticker} Inc.`,
    exchange: 'US',
    currency: 'USD',
  }

  if (!hasApiKey()) {
    const known = MOCK_TICKERS.find((item) => item.symbol === ticker)
    return {
      source: 'mock',
      meta: known ?? fallbackMeta,
      warning:
        'MASSIVE_API_KEY is not set. Showing mock ticker details.',
    }
  }

  const cacheKey = `meta:${ticker}`
  const cached = getCached<TickerMeta>(cacheKey)
  if (cached) {
    return { source: 'massive', meta: cached }
  }

  try {
    const payload = await massiveFetch<{ results?: MassiveTickerRow & { currency_name?: string } }>(
      `/v3/reference/tickers/${encodeURIComponent(ticker)}`,
    )
    const row = payload.results
    if (!row) {
      throw new Error(`No details for ${ticker}`)
    }

    const meta: TickerMeta = {
      symbol: row.ticker || ticker,
      name: row.name || fallbackMeta.name,
      exchange: exchangeLabel(row.primary_exchange),
      currency: (row.currency_name ?? 'usd').toUpperCase(),
    }

    return { source: 'massive', meta: setCache(cacheKey, meta) }
  } catch (error) {
    const known = MOCK_TICKERS.find((item) => item.symbol === ticker)
    return {
      source: 'mock',
      meta: known ?? fallbackMeta,
      warning:
        error instanceof Error
          ? `Massive ticker details failed (${error.message}). Using fallback metadata.`
          : 'Massive ticker details failed. Using fallback metadata.',
    }
  }
}

export async function loadSeries(
  tickerInput: string,
  interval: TimeInterval,
): Promise<SeriesResult> {
  const ticker = normalizeTicker(tickerInput)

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
    const series = await fetchMassiveSeries(ticker, interval)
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

export async function loadNews(
  tickerInput: string,
  date: string,
): Promise<NewsResult> {
  const ticker = normalizeTicker(tickerInput)

  if (!hasApiKey()) {
    const news = mockNewsForDate(date)
    return {
      source: 'mock',
      items: news.items,
      focusedDate: news.focusedDate ?? date,
      isFallback: news.isFallback,
      warning:
        'MASSIVE_API_KEY is not set. Showing mock news. Add the key to .env to use Massive Stocks Basic.',
    }
  }

  try {
    const news = await fetchMassiveNews(ticker, date)
    return { source: 'massive', ...news }
  } catch (error) {
    const news = mockNewsForDate(date)
    return {
      source: 'mock',
      items: news.items,
      focusedDate: news.focusedDate ?? date,
      isFallback: news.isFallback,
      warning:
        error instanceof Error
          ? `Massive news fetch failed (${error.message}). Showing mock news.`
          : 'Massive news fetch failed. Showing mock news.',
    }
  }
}
