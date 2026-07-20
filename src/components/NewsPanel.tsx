import { useEffect, useState } from 'react'
import type { NewsItem } from '#/data/ticker'
import { getTickerNews } from '#/server/ticker.functions'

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
  const [items, setItems] = useState<NewsItem[]>([])
  const [focusedDate, setFocusedDate] = useState(date)
  const [isFallback, setIsFallback] = useState(false)
  const [loading, setLoading] = useState(true)
  const [warning, setWarning] = useState<string | undefined>()

  useEffect(() => {
    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoading(true)
      void getTickerNews({ data: { ticker, date } })
        .then((result) => {
          if (cancelled) return
          setItems(result.items)
          setFocusedDate(result.focusedDate)
          setIsFallback(result.isFallback)
          setWarning(result.warning)
        })
        .catch(() => {
          if (cancelled) return
          setItems([])
          setFocusedDate(date)
          setIsFallback(true)
          setWarning('Unable to load news for this date.')
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 160)

    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [ticker, date])

  const caption = isFallback
    ? `Nearest coverage · ${formatDisplayDate(focusedDate)}`
    : `Coverage · ${formatDisplayDate(focusedDate)}`

  return (
    <section className="news-panel" aria-live="polite">
      <header className="news-panel__header">
        <div>
          <p className="news-panel__eyebrow">Market desk · {ticker}</p>
          <h2 className="news-panel__title">{caption}</h2>
        </div>
        <p className="news-panel__hint">
          {loading
            ? 'Fetching stories…'
            : 'News follows the chart crosshair date'}
        </p>
      </header>

      {warning ? (
        <p className="news-panel__warning" role="status">
          {warning}
        </p>
      ) : null}

      {!loading && items.length === 0 ? (
        <p className="news-empty">No stories for this date.</p>
      ) : (
        <ul className="news-list">
          {items.map((item, index) => (
            <li
              key={item.id}
              className="news-item"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <div className="news-item__meta">
                <span className="news-item__source">{item.source}</span>
                <span className={`news-item__sentiment is-${item.sentiment}`}>
                  {item.sentiment}
                </span>
                <time dateTime={item.date}>{formatDisplayDate(item.date)}</time>
              </div>
              <h3 className="news-item__headline">{item.headline}</h3>
              <p className="news-item__summary">{item.summary}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
