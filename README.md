# Ticker Pulse

Single-page ticker performance viewer built with **TanStack Start**, **React**, **TypeScript**, and **Recharts**. Live market data comes from **Massive** (Stocks Basic).

## Features

- Interactive line chart for **NVDA** across intervals (`1D`, `1W`, `1M`, `3M`, `1Y`, `ALL`)
- Crosshair cursor (vertical + horizontal) while hovering the chart
- News panel synced to the active crosshair date
- Falls back to the most recent stories when the crosshair is inactive
- Server-side Massive fetches with in-memory caching (respects the free-tier 5 calls/min budget)
- Mock fallback when `MASSIVE_API_KEY` is missing or a request fails

## Massive setup (manual)

Automated signup from this environment was aborted: Massive requires email/GitHub/Google authentication you control. Complete setup locally:

1. Create a free **Stocks Basic** account at [massive.com/dashboard/signup](https://massive.com/dashboard/signup)
2. Confirm you stay on the **$0 Stocks Basic** plan (no card needed for Basic)
3. Copy an API key from [massive.com/dashboard/api-keys](https://massive.com/dashboard/api-keys)
4. In this project:

```bash
cp .env.example .env
# edit .env and set:
MASSIVE_API_KEY=your_key_here
```

5. Restart the dev server

## Getting started

```bash
npm install
cp .env.example .env   # then add MASSIVE_API_KEY when ready
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without a key the UI still works on mock NVDA data and shows a banner.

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
  components/              Chart, interval controls, news panel
  data/ticker.ts           Types + mock prices/news
  lib/massive.server.ts    Massive REST client + cache + fallbacks
  server/ticker.functions.ts  TanStack server functions
  routes/                  File routes
```
