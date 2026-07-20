import { useEffect, useMemo, useState } from 'react'
import {
  keepPreviousData,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { IntervalSelector } from '#/components/IntervalSelector'
import { NewsPanel } from '#/components/NewsPanel'
import { TickerChart } from '#/components/TickerChart'
import type { TimeInterval } from '#/data/ticker'
import {
  tickerDetailsQueryOptions,
  tickerSeriesQueryOptions,
} from '#/queries/ticker'

export const Route = createFileRoute('/$ticker')({
  loader: async ({ context, params }) => {
    const ticker = params.ticker.toUpperCase()
    await Promise.all([
      context.queryClient.ensureQueryData(tickerDetailsQueryOptions(ticker)),
      context.queryClient.ensureQueryData(
        tickerSeriesQueryOptions(ticker, '1M'),
      ),
    ])
    return { ticker }
  },
  head: ({ params }) => ({
    meta: [
      {
        title: `Ticker Pulse · ${params.ticker.toUpperCase()}`,
      },
    ],
  }),
  component: TickerPage,
})

function TickerPage() {
  const { ticker } = Route.useLoaderData()
  const [interval, setInterval] = useState<TimeInterval>('1M')
  const [activeDate, setActiveDate] = useState<string | null>(null)

  useEffect(() => {
    setInterval('1M')
    setActiveDate(null)
  }, [ticker])

  const detailsQuery = useSuspenseQuery(tickerDetailsQueryOptions(ticker))
  const seriesQuery = useQuery({
    ...tickerSeriesQueryOptions(ticker, interval),
    placeholderData: keepPreviousData,
  })

  const meta = detailsQuery.data.meta
  const series = seriesQuery.data?.series ?? []
  const change = seriesQuery.data?.change ?? { absolute: 0, percent: 0 }
  const source = seriesQuery.data?.source ?? detailsQuery.data.source
  const warning =
    detailsQuery.data.warning ??
    seriesQuery.data?.warning ??
    (seriesQuery.isError ? 'Unable to load live prices.' : undefined)

  const latest = series[series.length - 1]
  const newsDate = useMemo(() => {
    if (activeDate) return activeDate
    return latest?.date ?? new Date().toISOString().slice(0, 10)
  }, [activeDate, latest?.date])
  const isUp = change.absolute >= 0

  return (
    <main className="relative isolate mx-auto w-[min(1080px,calc(100%-2rem))] px-0 py-10 pb-16 max-sm:w-[min(100%-1.25rem,1080px)] max-sm:pt-7">
      <Atmosphere />

      <nav className="mb-5">
        <Link
          to="/"
          className="text-[0.92rem] font-semibold text-caramel no-underline hover:underline"
        >
          ← Search
        </Link>
      </nav>

      <section className="animate-rise mb-8">
        <p className="font-display mb-3 text-[clamp(2.75rem,7vw,4.5rem)] leading-[0.95] font-bold tracking-[-0.03em] text-caramel">
          Ticker Pulse
        </p>
        <h1 className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-2 text-base font-medium">
          <span className="font-mono text-lg tracking-[0.08em] text-caramel">
            {meta.symbol}
          </span>
          <span className="text-cream-muted">{meta.name}</span>
        </h1>
        <p className="mb-6 max-w-xl text-[1.05rem] leading-relaxed text-cream-muted">
          Scrub the line to read what moved the tape that day. Lift off and the
          desk snaps back to the latest coverage.
        </p>

        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2 max-sm:flex-col max-sm:items-start max-sm:gap-y-1.5">
          <p className="m-0 font-mono text-[clamp(1.75rem,4vw,2.35rem)] font-medium tracking-[-0.02em] text-cream">
            $
            {(latest?.price ?? 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
            })}
          </p>
          <p
            className={
              isUp
                ? 'm-0 font-mono text-[0.95rem] text-up'
                : 'm-0 font-mono text-[0.95rem] text-down'
            }
          >
            {isUp ? '+' : ''}
            {change.absolute.toFixed(2)} ({isUp ? '+' : ''}
            {change.percent.toFixed(2)}%) · {interval}
          </p>
          <p className="m-0 w-full text-sm text-cream-muted">
            {meta.exchange} · {meta.currency} ·{' '}
            {source === 'massive' ? 'Massive' : 'Mock data'}
            {seriesQuery.isFetching ? ' · Updating…' : ''}
          </p>
        </div>
      </section>

      {warning ? (
        <p
          className="mb-5 border border-down/30 bg-down/10 px-3.5 py-3 text-sm leading-snug text-down"
          role="status"
        >
          {warning}
        </p>
      ) : null}

      <section className="animate-rise mb-8 border border-coffee-600 bg-coffee-850/90 px-5 pt-5 pb-3 shadow-[0_18px_50px_rgba(0,0,0,0.28)] max-sm:px-3 max-sm:pt-4 max-sm:pb-2">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display m-0 text-[1.35rem] font-medium text-cream">
            Performance
          </h2>
          <IntervalSelector
            value={interval}
            onChange={(next) => {
              setInterval(next)
              setActiveDate(null)
            }}
          />
        </div>
        {series.length > 0 ? (
          <TickerChart
            data={series}
            interval={interval}
            onActiveDateChange={setActiveDate}
          />
        ) : (
          <p className="py-16 text-center text-cream-muted">
            {seriesQuery.isLoading ? 'Loading chart…' : 'No price data.'}
          </p>
        )}
      </section>

      <NewsPanel ticker={ticker} date={newsDate} />
    </main>
  )
}

function Atmosphere() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_80%_50%_at_12%_-8%,rgba(208,137,69,0.18),transparent_55%),radial-gradient(ellipse_55%_40%_at_90%_8%,rgba(139,99,66,0.16),transparent_50%),linear-gradient(165deg,#1c1511_0%,#140f0c_48%,#241c16_100%)]"
    >
      <div className="absolute inset-0 opacity-30 [background-image:url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27 viewBox=%270 0 120 120%27%3E%3Cpath d=%27M0 60h120M60 0v120%27 stroke=%27%23d08945%27 stroke-opacity=%270.08%27 stroke-width=%271%27 fill=%27none%27/%3E%3C/svg%3E')]" />
    </div>
  )
}
