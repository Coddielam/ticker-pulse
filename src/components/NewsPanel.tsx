import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { tickerNewsQueryOptions } from '#/queries/ticker'

type Props = {
  ticker: string
  date: string
}

function formatDisplayDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function NewsPanel({ ticker, date }: Props) {
  const newsQuery = useQuery({
    ...tickerNewsQueryOptions(ticker, date),
    placeholderData: keepPreviousData,
  })

  const items = newsQuery.data?.items ?? []
  const focusedDate = newsQuery.data?.focusedDate ?? date
  const isFallback = newsQuery.data?.isFallback ?? false
  const warning = newsQuery.isError
    ? 'Unable to load news for this date.'
    : newsQuery.data?.warning

  const caption = isFallback
    ? `Nearest coverage · ${formatDisplayDate(focusedDate)}`
    : `Coverage · ${formatDisplayDate(focusedDate)}`

  return (
    <section className="animate-rise" aria-live="polite">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-coffee-700/80 pb-3">
        <div>
          <p className="mb-1 text-xs font-semibold tracking-[0.12em] text-caramel uppercase">
            Market desk · {ticker}
          </p>
          <h2 className="font-display text-[clamp(1.4rem,3vw,1.85rem)] font-medium text-cream">
            {caption}
          </h2>
        </div>
        <p className="max-w-64 text-right text-sm leading-snug text-cream-muted max-sm:max-w-none max-sm:text-left">
          {newsQuery.isFetching
            ? 'Fetching stories…'
            : 'News follows the chart crosshair date'}
        </p>
      </header>

      {warning ? (
        <p className="mb-4 text-sm text-down" role="status">
          {warning}
        </p>
      ) : null}

      {!newsQuery.isLoading && items.length === 0 ? (
        <p className="text-cream-muted">No stories for this date.</p>
      ) : (
        <ul className="m-0 grid list-none gap-5 p-0">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="animate-fade-slide border-b border-coffee-700/80 pb-5 last:border-b-0 last:pb-0"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[0.72rem] text-cream-muted">
                <span className="font-medium text-cream">{item.source}</span>
                <span
                  className={
                    item.sentiment === 'bullish'
                      ? 'tracking-wide text-up uppercase'
                      : item.sentiment === 'bearish'
                        ? 'tracking-wide text-down uppercase'
                        : 'tracking-wide text-cream-muted uppercase'
                  }
                >
                  {item.sentiment}
                </span>
                <time dateTime={item.date}>{formatDisplayDate(item.date)}</time>
              </div>
              <h3 className="font-display mb-1.5 text-xl leading-snug font-medium text-cream">
                {item.headline}
              </h3>
              <p className="m-0 max-w-3xl text-[0.98rem] leading-relaxed text-cream-muted">
                {item.summary}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
