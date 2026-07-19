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
    <div className="chart-tooltip">
      <p className="chart-tooltip__label">{label}</p>
      <p className="chart-tooltip__price">
        ${point.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
      </p>
      <p className="chart-tooltip__meta">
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
}: {
  points?: Array<{ x: number; y: number }>
  width?: number
  height?: number
  left?: number
  top?: number
}) {
  const point = points?.[0]
  if (!point || width == null || height == null) return null

  return (
    <g className="chart-crosshair" pointerEvents="none">
      <line
        x1={point.x}
        y1={top}
        x2={point.x}
        y2={top + height}
        stroke="#0d7377"
        strokeWidth={1}
        strokeDasharray="4 4"
      />
      <line
        x1={left}
        y1={point.y}
        x2={left + width}
        y2={point.y}
        stroke="#0d7377"
        strokeWidth={1}
        strokeDasharray="4 4"
      />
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
    <div className="chart-shell">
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
            stroke="rgba(26, 46, 42, 0.08)"
            strokeDasharray="3 6"
            vertical={false}
          />
          <XAxis
            dataKey="label"
            tick={{ fill: '#4a635c', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
            tickLine={false}
            axisLine={false}
            interval={tickInterval}
            minTickGap={28}
          />
          <YAxis
            domain={yDomain}
            tick={{ fill: '#4a635c', fontSize: 12, fontFamily: 'IBM Plex Mono, monospace' }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => `$${v.toFixed(0)}`}
          />
          <Tooltip
            content={<ChartTooltip />}
            cursor={<CrosshairCursor />}
            isAnimationActive={false}
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#0d7377"
            strokeWidth={2.25}
            dot={false}
            activeDot={{
              r: 5,
              stroke: '#0d7377',
              strokeWidth: 2,
              fill: '#f3f8f6',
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
