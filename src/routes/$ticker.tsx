import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { IntervalSelector } from '#/components/IntervalSelector'
import { NewsPanel } from '#/components/NewsPanel'
import { TickerChart } from '#/components/TickerChart'
import {
  getChange,
  getLatestPrice,
  getPriceSeries,
  type PricePoint,
  type TickerMeta,
  type TimeInterval,
} from '#/data/ticker'
import { getTickerDetails, getTickerSeries } from '#/server/ticker.functions'

export const Route = createFileRoute('/$ticker')({
  loader: async ({ params }) => {
    const ticker = params.ticker.toUpperCase()
    const [details, seriesResult] = await Promise.all([
      getTickerDetails({ data: { ticker } }),
      getTickerSeries({ data: { ticker, interval: '1M' } }),
    ])
    return { ticker, details, seriesResult }
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: loaderData
          ? `Ticker Pulse · ${loaderData.details.meta.symbol}`
          : 'Ticker Pulse',
      },
    ],
  }),
  component: TickerPage,
})

function TickerPage() {
  const initial = Route.useLoaderData()
  const ticker = initial.ticker
  const [meta, setMeta] = useState<TickerMeta>(initial.details.meta)
  const [interval, setInterval] = useState<TimeInterval>('1M')
  const [activeDate, setActiveDate] = useState<string | null>(null)
  const [series, setSeries] = useState<PricePoint[]>(initial.seriesResult.series)
  const [change, setChange] = useState(initial.seriesResult.change)
  const [source, setSource] = useState(initial.seriesResult.source)
  const [warning, setWarning] = useState<string | undefined>(
    initial.details.warning ?? initial.seriesResult.warning,
  )
  const [loadingSeries, setLoadingSeries] = useState(false)
  const skipInitialSeries = useRef(true)

  useEffect(() => {
    setMeta(initial.details.meta)
    setSeries(initial.seriesResult.series)
    setChange(initial.seriesResult.change)
    setSource(initial.seriesResult.source)
    setWarning(initial.details.warning ?? initial.seriesResult.warning)
    setInterval('1M')
    setActiveDate(null)
    skipInitialSeries.current = true
  }, [initial])

  useEffect(() => {
    if (skipInitialSeries.current && interval === '1M') {
      skipInitialSeries.current = false
      return
    }

    let cancelled = false
    setLoadingSeries(true)

    void getTickerSeries({ data: { ticker, interval } })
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
  }, [ticker, interval])

  const latest = series[series.length - 1] ?? getLatestPrice(interval)
  const newsDate = useMemo(() => {
    if (activeDate) return activeDate
    return latest.date
  }, [activeDate, latest.date])
  const isUp = change.absolute >= 0

  return (
    <main className="page">
      <div className="page__atmosphere" aria-hidden="true" />

      <nav className="ticker-nav">
        <Link to="/" className="ticker-nav__back">
          ← Search
        </Link>
      </nav>

      <section className="hero">
        <p className="brand">Ticker Pulse</p>
        <h1 className="hero__symbol">
          <span className="hero__ticker">{meta.symbol}</span>
          <span className="hero__name">{meta.name}</span>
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
            {meta.exchange} · {meta.currency} ·{' '}
            {source === 'massive' ? 'Massive' : 'Mock data'}
            {loadingSeries ? ' · Updating…' : ''}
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

      <NewsPanel ticker={ticker} date={newsDate} />
    </main>
  )
}
