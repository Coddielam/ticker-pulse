import type { NewsItem } from '#/data/ticker'

type Props = {
  items: NewsItem[]
  focusedDate: string | null
  isFallback: boolean
  hasCrosshairFocus: boolean
}

function formatDisplayDate(date: string | null): string {
  if (!date) return 'Latest'
  return new Date(`${date}T12:00:00`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function NewsPanel({
  items,
  focusedDate,
  isFallback,
  hasCrosshairFocus,
}: Props) {
  const caption = hasCrosshairFocus
    ? isFallback
      ? `Nearest coverage · ${formatDisplayDate(focusedDate)}`
      : `Coverage · ${formatDisplayDate(focusedDate)}`
    : 'Most recent news'

  return (
    <section className="news-panel" aria-live="polite">
      <header className="news-panel__header">
        <div>
          <p className="news-panel__eyebrow">Market desk</p>
          <h2 className="news-panel__title">{caption}</h2>
        </div>
        <p className="news-panel__hint">
          {hasCrosshairFocus
            ? 'Hover the chart to scrub the timeline'
            : 'Move across the chart to focus a date'}
        </p>
      </header>

      {items.length === 0 ? (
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
                <span
                  className={`news-item__sentiment is-${item.sentiment}`}
                >
                  {item.sentiment}
                </span>
                <time dateTime={item.date}>
                  {formatDisplayDate(item.date)}
                </time>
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
