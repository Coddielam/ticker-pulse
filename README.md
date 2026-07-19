# Ticker Pulse

Single-page ticker performance viewer built with **TanStack Start**, **React**, **TypeScript**, and **Recharts**.

## Features

- Interactive line chart for **NVDA** across intervals (`1D`, `1W`, `1M`, `3M`, `1Y`, `ALL`)
- Crosshair cursor (vertical + horizontal) while hovering the chart
- News panel synced to the active crosshair date
- Falls back to the most recent stories when the crosshair is inactive

Price and news data are mocked locally in `src/data/ticker.ts` so the app runs without API keys.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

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
  components/     Chart, interval controls, news panel
  data/ticker.ts  Mock prices + dated news
  routes/         TanStack file routes
```
