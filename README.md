# Ticker Pulse

Search any US ticker, then scrub an interactive Recharts chart with date-linked Massive news.

## Features

- Google-like home search at `/`
- Ticker detail pages at `/$ticker`
- Interactive line chart across intervals (`1D`, `1W`, `1M`, `3M`, `1Y`, `ALL`)
- `NewsPanel` accepts `{ ticker, date }` and loads news via TanStack Query
- Server functions consumed through `queryOptions` + `useQuery` / `useSuspenseQuery`
- Tailwind CSS with a dark coffee-brown theme
- Massive Stocks Basic integration with caching + mock fallbacks

## Stack notes

- Server functions live in `src/server/ticker.functions.ts`
- Query option factories live in `src/queries/ticker.ts`
- Router wires `QueryClient` via `setupRouterSsrQueryIntegration`
- Route loaders use `ensureQueryData` for critical ticker SSR data

## Massive setup (manual)

1. Create a free **Stocks Basic** account at [massive.com/dashboard/signup](https://massive.com/dashboard/signup)
2. Copy an API key from [massive.com/dashboard/api-keys](https://massive.com/dashboard/api-keys)
3. Locally:

```bash
cp .env.example .env
# set MASSIVE_API_KEY=your_key_here
```

4. Restart the dev server

## Getting started

```bash
npm install
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), search a ticker, then open a result.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite/TanStack Start dev server |
| `npm run build` | Production build |
| `npm run preview` | Preview the production build |
| `npm run test` | Run Vitest |

## Project layout

```
src/
  components/                 Chart, intervals, NewsPanel (useQuery)
  data/ticker.ts              Types + mock prices/news/search catalog
  lib/massive.server.ts       Massive REST client + cache + fallbacks
  queries/ticker.ts           queryOptions factories
  server/ticker.functions.ts  TanStack server functions
  routes/
    index.tsx                 Search home (useQuery)
    $ticker.tsx               Ticker page (ensureQueryData + useQuery)
```
