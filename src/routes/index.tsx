import { useEffect, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { IntervalSelector } from '#/components/IntervalSelector'
import { NewsPanel } from '#/components/NewsPanel'
import { TickerChart } from '#/components/TickerChart'
import {
  TICKER,
  getChange,
  getLatestPrice,
  getNewsForDate,
  getPriceSeries,
  type NewsItem,
  type PricePoint,
  type TimeInterval,
} from '#/data/ticker'
import { getTickerNews, getTickerSeries } from '#/server/ticker.functions'

export const Route = createFileRoute('/')({
  loader: async () => {
    const [seriesResult, newsResult] = await Promise.all([
      getTickerSeries({ data: { interval: '1M' } }),
      getTickerNews({ data: { date: null } }),
    ])
    return { seriesResult, newsResult }
  },
  component: Home,
})

function Home() {
  const initial = Route.useLoaderData()
  const [interval, setInterval] = useState<TimeInterval>('1M')
  const [activeDate, setActiveDate] = useState<string | null>(null)
  const [series, setSeries] = useState<PricePoint[]>(initial.seriesResult.series)
  const [change, setChange] = useState(initial.seriesResult.change)
  const [newsItems, setNewsItems] = useState<NewsItem[]>(initial.newsResult.items)
  const [focusedDate, setFocusedDate] = useState<string | null>(
    initial.newsResult.focusedDate,
  )
  const [isFallback, setIsFallback] = useState(initial.newsResult.isFallback)
  const [source, setSource] = useState(initial.seriesResult.source)
  const [warning, setWarning] = useState<string | undefined>(
    initial.seriesResult.warning ?? initial.newsResult.warning,
  )
  const [loadingSeries, setLoadingSeries] = useState(false)
  const [loadingNews, setLoadingNews] = useState(false)
  const skipInitialSeries = useRef(true)
  const skipInitialNews = useRef(true)

  useEffect(() => {
    if (skipInitialSeries.current && interval === '1M') {
      skipInitialSeries.current = false
      return
    }

    let cancelled = false
    setLoadingSeries(true)

    void getTickerSeries({ data: { interval } })
      .then((result) => {
        if (cancelled) return
        setSeries(result.series)
        setChange(result.change)
        setSource(result.source)
        setWarning(result.warning)
      })
      .catch(() => {
        if (cancelled) return
        const fallback = getPriceSeries(interval)
        setSeries(fallback)
        setChange(getChange(interval))
        setSource('mock')
        setWarning('Unable to load live prices. Showing mock data.')
      })
      .finally(() => {
        if (!cancelled) setLoadingSeries(false)
      })

    return () => {
      cancelled = true
    }
  }, [interval])

  useEffect(() => {
    if (skipInitialNews.current && activeDate === null) {
      skipInitialNews.current = false
      return
    }

    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoadingNews(true)
      void getTickerNews({ data: { date: activeDate } })
        .then((result) => {
          if (cancelled) return
          setNewsItems(result.items)
          setFocusedDate(result.focusedDate)
          setIsFallback(result.isFallback)
          if (result.warning) setWarning(result.warning)
        })
        .catch(() => {
          if (cancelled) return
          const fallback = getNewsForDate(activeDate)
          setNewsItems(fallback.items)
          setFocusedDate(fallback.focusedDate)
          setIsFallback(fallback.isFallback)
          setWarning('Unable to load live news. Showing mock coverage.')
        })
        .finally(() => {
          if (!cancelled) setLoadingNews(false)
        })
    }, activeDate ? 180 : 0)

    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [activeDate])

  const latest = series[series.length - 1] ?? getLatestPrice(interval)
  const isUp = change.absolute >= 0

  return (
    <main className="page">
      <div className="page__atmosphere" aria-hidden="true" />

      <section className="hero">
        <p className="brand">Ticker Pulse</p>
        <h1 className="hero__symbol">
          <span className="hero__ticker">{TICKER.symbol}</span>
          <span className="hero__name">{TICKER.name}</span>
        </h1>
        <p className="hero__lede">
          Scrub the line to read what moved the tape that day. Lift off and the
          desk snaps back to the latest coverage.
        </p>

        <div className="hero__quote">
          <p className="hero__price">
            $
            {latest.price.toLocaleString('en-US', {
              minimumFractionDigits: 2,
            })}
          </p>
          <p className={isUp ? 'hero__change is-up' : 'hero__change is-down'}>
            {isUp ? '+' : ''}
            {change.absolute.toFixed(2)} ({isUp ? '+' : ''}
            {change.percent.toFixed(2)}%) · {interval}
          </p>
          <p className="hero__exchange">
            {TICKER.exchange} · {TICKER.currency} ·{' '}
            {source === 'massive' ? 'Massive' : 'Mock data'}
            {loadingSeries || loadingNews ? ' · Updating…' : ''}
          </p>
        </div>
      </section>

      {warning ? (
        <p className="data-banner" role="status">
          {warning}
        </p>
      ) : null}

      <section className="chart-section">
        <div className="chart-section__bar">
          <h2 className="chart-section__title">Performance</h2>
          <IntervalSelector
            value={interval}
            onChange={(next) => {
              setInterval(next)
              setActiveDate(null)
            }}
          />
        </div>
        <TickerChart
          data={series}
          interval={interval}
          onActiveDateChange={setActiveDate}
        />
      </section>

      <NewsPanel
        items={newsItems}
        focusedDate={focusedDate}
        isFallback={isFallback}
        hasCrosshairFocus={activeDate !== null}
      />
    </main>
  )
}
