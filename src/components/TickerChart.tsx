import { useMemo } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { PricePoint, TimeInterval } from '#/data/ticker'

type Props = {
  data: PricePoint[]
  interval: TimeInterval
  onActiveDateChange: (date: string | null) => void
}

type TooltipPayload = {
  payload?: PricePoint
  value?: number
}

const CHART = {
  line: '#d08945',
  grid: 'rgba(201, 184, 166, 0.12)',
  tick: '#c9b8a6',
  activeFill: '#1c1511',
} as const

function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TooltipPayload[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  const point = payload[0]?.payload
  if (!point) return null

  return (
    <div className="border-0 bg-coffee-950 px-2.5 py-2 text-cream shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
      <p className="m-0 mb-0.5 text-xs text-cream-muted">{label}</p>
      <p className="m-0 font-mono text-base font-medium">
        ${point.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </p>
      <p className="mt-0.5 mb-0 font-mono text-[0.72rem] text-cream-muted">
        Vol {(point.volume / 1_000_000).toFixed(1)}M
      </p>
    </div>
  )
}

/** Vertical + horizontal crosshair locked to the active point. */
function CrosshairCursor({
  points,
  width,
  height,
  left = 0,
  top = 0,
  payload,
  // Passed by us:
  yDomain,
}: {
  points?: Array<{ x: number; y: number }>
  width?: number
  height?: number
  left?: number
  top?: number
  payload?: Array<{ value?: number; payload?: PricePoint }>
  // Passed by us:
  yDomain?: [number, number]
}) {
  const point = points?.[0]
  const price =
    payload?.[0]?.value ?? payload?.[0]?.payload?.price ?? null

  const canDrawVertical =
    point != null && width != null && height != null
  const canDrawHorizontal =
    canDrawVertical && price != null && yDomain != null

  const priceY = canDrawHorizontal
    ? top +
      ((yDomain[1] - price) / (yDomain[1] - yDomain[0])) * height
    : null

  if (!canDrawVertical) return null

  return (
    <g pointerEvents="none">
      <line
        x1={point.x}
        y1={top}
        x2={point.x}
        y2={top + height}
        stroke={CHART.line}
        strokeWidth={1}
        strokeDasharray="4 4"
      />
      {priceY != null ? (
        <line
          x1={left}
          y1={priceY}
          x2={left + width!}
          y2={priceY}
          stroke={CHART.line}
          strokeWidth={1}
          strokeDasharray="4 4"
        />
      ) : null}
    </g>
  )
}

export function TickerChart({ data, interval, onActiveDateChange }: Props) {
  const yDomain = useMemo(() => {
    const prices = data.map((d) => d.price)
    const min = Math.min(...prices)
    const max = Math.max(...prices)
    const pad = (max - min) * 0.08 || 1
    return [Number((min - pad).toFixed(2)), Number((max + pad).toFixed(2))] as [
      number,
      number,
    ]
  }, [data])

  const tickInterval = useMemo(() => {
    if (data.length <= 8) return 0
    return Math.floor(data.length / 6)
  }, [data.length])

  return (
    <div className="h-[clamp(260px,42vw,380px)] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 12, right: 12, left: 0, bottom: 4 }}
          onMouseMove={(state) => {
            const point = state?.activePayload?.[0]?.payload as
              | PricePoint
              | undefined
            onActiveDateChange(point?.date ?? null)
          }}
          onMouseLeave={() => onActiveDateChange(null)}
        >
          <CartesianGrid
            stroke={CHART.grid}
            strokeDasharray="3 6"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{
              fill: CHART.tick,
              fontSize: 12,
              fontFamily: 'IBM Plex Mono, monospace',
            }}
            tickLine={false}
            axisLine={false}
            interval={tickInterval}
            minTickGap={28}
          />
          <YAxis
            domain={yDomain}
            tick={{
              fill: CHART.tick,
              fontSize: 12,
              fontFamily: 'IBM Plex Mono, monospace',
            }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => `$${v.toFixed(0)}`}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={<CrosshairCursor yDomain={yDomain} />}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke={CHART.line}
            strokeWidth={2.25}
            dot={false}
            activeDot={{
              r: 5,
              stroke: CHART.line,
              strokeWidth: 2,
              fill: CHART.activeFill,
            }}
            animationDuration={650}
            animationEasing="ease-out"
            key={interval}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
