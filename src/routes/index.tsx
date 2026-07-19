import { useMemo, useState } from 'react'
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
  type TimeInterval,
} from '#/data/ticker'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const [interval, setInterval] = useState<TimeInterval>('1M')
  const [activeDate, setActiveDate] = useState<string | null>(null)

  const series = useMemo(() => getPriceSeries(interval), [interval])
  const latest = useMemo(() => getLatestPrice(interval), [interval])
  const change = useMemo(() => getChange(interval), [interval])
  const news = useMemo(() => getNewsForDate(activeDate), [activeDate])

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
            ${latest.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className={isUp ? 'hero__change is-up' : 'hero__change is-down'}>
            {isUp ? '+' : ''}
            {change.absolute.toFixed(2)} ({isUp ? '+' : ''}
            {change.percent.toFixed(2)}%) · {interval}
          </p>
          <p className="hero__exchange">
            {TICKER.exchange} · {TICKER.currency}
          </p>
        </div>
      </section>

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
        items={news.items}
        focusedDate={news.focusedDate}
        isFallback={news.isFallback}
        hasCrosshairFocus={activeDate !== null}
      />
    </main>
  )
}
