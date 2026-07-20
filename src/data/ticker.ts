export type TimeInterval = '1D' | '1W' | '1M' | '3M' | '1Y' | 'ALL'

export type PricePoint = {
  date: string
  label: string
  price: number
  volume: number
}

export type NewsItem = {
  id: string
  date: string
  headline: string
  summary: string
  source: string
  sentiment: 'bullish' | 'bearish' | 'neutral'
}

export type TickerMeta = {
  symbol: string
  name: string
  exchange: string
  currency: string
}

export type TickerSearchHit = {
  ticker: string
  name: string
  market: string
  primaryExchange: string
  currency: string
}

export const TICKER: TickerMeta = {
  symbol: 'NVDA',
  name: 'NVIDIA Corporation',
  exchange: 'NASDAQ',
  currency: 'USD',
}

/** Small offline catalog used when Massive search is unavailable. */
export const MOCK_TICKERS: TickerMeta[] = [
  TICKER,
  {
    symbol: 'AAPL',
    name: 'Apple Inc.',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'MSFT',
    name: 'Microsoft Corporation',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'GOOGL',
    name: 'Alphabet Inc. Class A',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'AMZN',
    name: 'Amazon.com Inc.',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'META',
    name: 'Meta Platforms Inc.',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'TSLA',
    name: 'Tesla Inc.',
    exchange: 'NASDAQ',
    currency: 'USD',
  },
  {
    symbol: 'JPM',
    name: 'JPMorgan Chase & Co.',
    exchange: 'NYSE',
    currency: 'USD',
  },
]

export const INTERVALS: TimeInterval[] = ['1D', '1W', '1M', '3M', '1Y', 'ALL']

function formatDay(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function formatLabel(d: Date, interval: TimeInterval): string {
  if (interval === '1D') {
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
  }
  if (interval === '1W' || interval === '1M') {
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
}

/** Deterministic pseudo-random walk so the chart looks stable across reloads. */
function seededNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898) * 43758.5453
  return x - Math.floor(x)
}

function buildSeries(
  count: number,
  startPrice: number,
  stepMs: number,
  end: Date,
  interval: TimeInterval,
  volatility: number,
): PricePoint[] {
  const points: PricePoint[] = []
  let price = startPrice

  for (let i = 0; i < count; i++) {
    const t = new Date(end.getTime() - (count - 1 - i) * stepMs)
    const n = seededNoise(i + count * 17)
    const drift = (n - 0.48) * volatility
    price = Math.max(8, price * (1 + drift))
    points.push({
      date: formatDay(t),
      label: formatLabel(t, interval),
      price: Number(price.toFixed(2)),
      volume: Math.round(18_000_000 + n * 42_000_000),
    })
  }

  return points
}

const END = new Date('2026-07-17T16:00:00Z')

const SERIES: Record<TimeInterval, PricePoint[]> = {
  '1D': buildSeries(78, 128.4, 5 * 60 * 1000, END, '1D', 0.0018),
  '1W': buildSeries(35, 121.2, 4 * 60 * 60 * 1000, END, '1W', 0.006),
  '1M': buildSeries(22, 112.8, 24 * 60 * 60 * 1000, END, '1M', 0.012),
  '3M': buildSeries(66, 98.5, 24 * 60 * 60 * 1000, END, '3M', 0.015),
  '1Y': buildSeries(52, 72.1, 7 * 24 * 60 * 60 * 1000, END, '1Y', 0.028),
  ALL: buildSeries(72, 18.4, 30 * 24 * 60 * 60 * 1000, END, 'ALL', 0.045),
}

export function getPriceSeries(interval: TimeInterval): PricePoint[] {
  return SERIES[interval]
}

export function getLatestPrice(interval: TimeInterval = '1M'): PricePoint {
  const series = SERIES[interval]
  return series[series.length - 1]!
}

export function getChange(interval: TimeInterval): {
  absolute: number
  percent: number
} {
  const series = SERIES[interval]
  const first = series[0]!.price
  const last = series[series.length - 1]!.price
  const absolute = Number((last - first).toFixed(2))
  const percent = Number((((last - first) / first) * 100).toFixed(2))
  return { absolute, percent }
}

export const NEWS: NewsItem[] = [
  {
    id: 'n1',
    date: '2026-07-17',
    headline: 'NVIDIA holds near session highs as AI chip demand stays firm',
    summary:
      'Shares finished the week with steady gains after analysts reiterated upside on data-center GPU backlog through the second half of 2026.',
    source: 'Market Wire',
    sentiment: 'bullish',
  },
  {
    id: 'n2',
    date: '2026-07-16',
    headline: 'Cloud providers expand accelerator orders for next-gen clusters',
    summary:
      'Multiple hyperscalers signaled incremental CapEx for GPU capacity, lifting semiconductor peers alongside NVDA.',
    source: 'Tech Ledger',
    sentiment: 'bullish',
  },
  {
    id: 'n3',
    date: '2026-07-15',
    headline: 'Options market prices muted near-term move into earnings quiet period',
    summary:
      'Implied volatility cooled after last week’s run-up, with traders favoring call spreads rather than outright leverage.',
    source: 'Derivatives Desk',
    sentiment: 'neutral',
  },
  {
    id: 'n4',
    date: '2026-07-14',
    headline: 'Export licensing headlines spark brief midday pullback',
    summary:
      'A report on tighter chip shipment reviews knocked the stock off the morning high before buyers stepped back in.',
    source: 'Policy Watch',
    sentiment: 'bearish',
  },
  {
    id: 'n5',
    date: '2026-07-10',
    headline: 'Software partners showcase CUDA-native inference stacks',
    summary:
      'Enterprise demos highlighted lower latency on NVIDIA silicon, reinforcing the platform moat narrative among institutional holders.',
    source: 'Enterprise Daily',
    sentiment: 'bullish',
  },
  {
    id: 'n6',
    date: '2026-07-03',
    headline: 'Rivals compete for share in mid-range AI accelerators',
    summary:
      'Rival silicon announcements pressured the tape early, though NVDA retained leadership in high-end training GPUs.',
    source: 'Chip Review',
    sentiment: 'neutral',
  },
  {
    id: 'n7',
    date: '2026-06-26',
    headline: 'Data-center power constraints cited as pacing factor for deployments',
    summary:
      'Utility interconnection delays may stretch some GPU rack rollouts, tempering near-term unit growth expectations.',
    source: 'Infrastructure Note',
    sentiment: 'bearish',
  },
  {
    id: 'n8',
    date: '2026-06-18',
    headline: 'NVIDIA expands automotive design wins for L4 compute platforms',
    summary:
      'New OEM commitments for DRIVE platforms added a secondary growth thread beyond cloud and enterprise AI.',
    source: 'Auto Tech',
    sentiment: 'bullish',
  },
  {
    id: 'n9',
    date: '2026-05-22',
    headline: 'Quarterly results beat on data-center revenue; guidance mixed',
    summary:
      'Top-line strength was offset by cautious commentary on supply sequencing, sending the stock into a two-session consolidation.',
    source: 'Earnings Wire',
    sentiment: 'neutral',
  },
  {
    id: 'n10',
    date: '2026-04-09',
    headline: 'Institutional 13F filings show continued mega-cap accumulation',
    summary:
      'Large asset managers increased NVDA exposure into spring strength, with average cost bases still well below spot.',
    source: 'Fund Flow',
    sentiment: 'bullish',
  },
  {
    id: 'n11',
    date: '2026-03-12',
    headline: 'Memory pricing cycle lifts GPU BOM costs in analyst models',
    summary:
      'HBM tightness fed margin debates, though management previously framed pricing power as a partial offset.',
    source: 'Supply Chain',
    sentiment: 'bearish',
  },
  {
    id: 'n12',
    date: '2026-01-28',
    headline: 'CES demos spotlight agentic PC features on GeForce platforms',
    summary:
      'Consumer GPU refresh chatter returned after on-device AI demos, supporting a broader product-cycle story.',
    source: 'Consumer Tech',
    sentiment: 'bullish',
  },
]

/** News for a calendar date; falls back to nearest prior item, then most recent. */
export function getNewsForDate(date: string | null): {
  items: NewsItem[]
  focusedDate: string | null
  isFallback: boolean
} {
  const sorted = [...NEWS].sort((a, b) => b.date.localeCompare(a.date))

  if (!date) {
    return {
      items: sorted.slice(0, 3),
      focusedDate: sorted[0]?.date ?? null,
      isFallback: true,
    }
  }

  const exact = sorted.filter((n) => n.date === date)
  if (exact.length > 0) {
    return { items: exact, focusedDate: date, isFallback: false }
  }

  const prior = sorted.filter((n) => n.date <= date)
  if (prior.length > 0) {
    const nearestDate = prior[0]!.date
    return {
      items: prior.filter((n) => n.date === nearestDate),
      focusedDate: nearestDate,
      isFallback: true,
    }
  }

  return {
    items: sorted.slice(0, 3),
    focusedDate: sorted[0]?.date ?? null,
    isFallback: true,
  }
}
