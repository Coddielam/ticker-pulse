import { useEffect, useId, useState } from 'react'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import type { TickerSearchHit } from '#/data/ticker'
import { searchTickerSymbols } from '#/server/ticker.functions'

export const Route = createFileRoute('/')({
  component: SearchHome,
})

function SearchHome() {
  const navigate = useNavigate()
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<TickerSearchHit[]>([])
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState<string | undefined>()
  const [searched, setSearched] = useState(false)

  useEffect(() => {
    const trimmed = query.trim()
    if (trimmed.length < 1) {
      setResults([])
      setSearched(false)
      setWarning(undefined)
      setLoading(false)
      return
    }

    let cancelled = false
    const handle = window.setTimeout(() => {
      setLoading(true)
      void searchTickerSymbols({ data: { query: trimmed } })
        .then((response) => {
          if (cancelled) return
          setResults(response.results)
          setWarning(response.warning)
          setSearched(true)
        })
        .catch(() => {
          if (cancelled) return
          setResults([])
          setWarning('Search failed. Try again.')
          setSearched(true)
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 220)

    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [query])

  return (
    <main className="search-page">
      <div className="page__atmosphere" aria-hidden="true" />

      <div className="search-shell">
        <p className="search-brand">Ticker Pulse</p>
        <p className="search-tagline">Find a symbol. Scrub the tape.</p>

        <form
          className="search-form"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            const first = results[0]
            if (first) {
              void navigate({
                to: '/$ticker',
                params: { ticker: first.ticker },
              })
            }
          }}
        >
          <label className="sr-only" htmlFor={inputId}>
            Search tickers
          </label>
          <div className="search-bar">
            <svg
              className="search-bar__icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
              />
              <path
                d="M16.5 16.5L21 21"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <input
              id={inputId}
              className="search-bar__input"
              type="search"
              value={query}
              autoComplete="off"
              autoFocus
              placeholder="Search tickers or companies"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </form>

        {warning ? (
          <p className="search-warning" role="status">
            {warning}
          </p>
        ) : null}

        <div className="search-results" aria-live="polite">
          {loading ? <p className="search-status">Searching…</p> : null}

          {!loading && searched && results.length === 0 ? (
            <p className="search-status">No tickers matched “{query.trim()}”.</p>
          ) : null}

          {results.length > 0 ? (
            <ul className="search-list">
              {results.map((hit) => (
                <li key={hit.ticker}>
                  <Link
                    to="/$ticker"
                    params={{ ticker: hit.ticker }}
                    className="search-hit"
                  >
                    <span className="search-hit__ticker">{hit.ticker}</span>
                    <span className="search-hit__name">{hit.name}</span>
                    <span className="search-hit__meta">
                      {hit.primaryExchange} · {hit.currency}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </main>
  )
}
