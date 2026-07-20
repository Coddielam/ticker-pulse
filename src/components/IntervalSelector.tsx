import type { TimeInterval } from '#/data/ticker'
import { INTERVALS } from '#/data/ticker'

type Props = {
  value: TimeInterval
  onChange: (interval: TimeInterval) => void
}

export function IntervalSelector({ value, onChange }: Props) {
  return (
    <div className="flex flex-wrap gap-1" role="tablist" aria-label="Chart time interval">
      {INTERVALS.map((interval) => {
        const active = interval === value
        return (
          <button
            key={interval}
            type="button"
            role="tab"
            aria-selected={active}
            className={
              active
                ? 'bg-caramel px-2.5 py-1.5 font-mono text-xs font-medium tracking-wide text-coffee-950 transition-colors'
                : 'bg-transparent px-2.5 py-1.5 font-mono text-xs font-medium tracking-wide text-cream-muted transition-colors hover:bg-coffee-700/60 hover:text-cream'
            }
            onClick={() => onChange(interval)}
          >
            {interval}
          </button>
        )
      })}
    </div>
  )
}
