import { useEffect, useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { tickerSearchQueryOptions } from '#/queries/ticker'

export const Route = createFileRoute('/')({
  component: SearchHome,
})

function SearchHome() {
  const navigate = useNavigate()
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 220)
    return () => window.clearTimeout(handle)
  }, [query])

  const searchQuery = useQuery(tickerSearchQueryOptions(debouncedQuery))
  const results = searchQuery.data?.results ?? []
  const warning = searchQuery.isError
    ? 'Search failed. Try again.'
    : searchQuery.data?.warning
  const searched = debouncedQuery.length > 0 && !searchQuery.isFetching

  return (
    <main className="relative isolate grid min-h-dvh place-items-center px-4 py-8 pb-16">
      <Atmosphere />

      <div className="animate-rise w-full max-w-xl text-center">
        <p className="font-display mb-2 text-[clamp(3rem,9vw,4.75rem)] leading-[0.95] font-bold tracking-[-0.03em] text-caramel">
          Ticker Pulse
        </p>
        <p className="mb-7 text-[1.05rem] text-cream-muted">
          Find a symbol. Scrub the tape.
        </p>

        <form
          className="mx-auto mb-4"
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
          <div className="flex w-full items-center gap-3 border border-coffee-600 bg-coffee-850 px-4 py-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.35)] transition-[border-color,box-shadow] focus-within:border-caramel/50 focus-within:shadow-[0_18px_50px_rgba(0,0,0,0.5)]">
            <svg
              className="size-[1.15rem] shrink-0 text-cream-muted"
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
              className="min-w-0 flex-1 border-0 bg-transparent text-[1.05rem] text-cream outline-none placeholder:text-cream-muted/70"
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
          <p className="mt-3 text-sm text-down" role="status">
            {warning}
          </p>
        ) : null}

        <div className="mt-4 text-left" aria-live="polite">
          {searchQuery.isFetching ? (
            <p className="m-0 text-sm text-cream-muted">Searching…</p>
          ) : null}

          {searched && results.length === 0 ? (
            <p className="m-0 text-sm text-cream-muted">
              No tickers matched “{debouncedQuery}”.
            </p>
          ) : null}

          {results.length > 0 ? (
            <ul className="m-0 list-none border border-coffee-600 bg-coffee-850 p-0 shadow-[0_18px_50px_rgba(0,0,0,0.35)]">
              {results.map((hit) => (
                <li key={hit.ticker} className="border-b border-coffee-700 last:border-b-0">
                  <Link
                    to="/$ticker"
                    params={{ ticker: hit.ticker }}
                    className="grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 gap-y-1 px-4 py-3.5 text-inherit no-underline transition-colors hover:bg-coffee-700/70 focus-visible:bg-coffee-700/70 focus-visible:outline-none"
                  >
                    <span className="font-mono font-medium tracking-wide text-caramel">
                      {hit.ticker}
                    </span>
                    <span className="truncate text-cream">{hit.name}</span>
                    <span className="font-mono text-[0.72rem] text-cream-muted">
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
