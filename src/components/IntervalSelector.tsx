import type { TimeInterval } from '#/data/ticker'
import { INTERVALS } from '#/data/ticker'

type Props = {
  value: TimeInterval
  onChange: (interval: TimeInterval) => void
}

export function IntervalSelector({ value, onChange }: Props) {
  return (
    <div
      className="interval-selector"
      role="tablist"
      aria-label="Chart time interval"
    >
      {INTERVALS.map((interval) => {
        const active = interval === value
        return (
          <button
            key={interval}
            type="button"
            role="tab"
            aria-selected={active}
            className={active ? 'interval-btn is-active' : 'interval-btn'}
            onClick={() => onChange(interval)}
          >
            {interval}
          </button>
        )
      })}
    </div>
  )
}
