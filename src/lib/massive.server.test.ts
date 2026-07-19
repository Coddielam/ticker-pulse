import { describe, expect, it } from 'vitest'
import { INTERVALS } from '#/data/ticker'
import { loadNews, loadSeries } from '#/lib/massive.server'

describe('massive loaders without API key', () => {
  it('falls back to mock price series for every interval', async () => {
    for (const interval of INTERVALS) {
      const result = await loadSeries(interval)
      expect(result.source).toBe('mock')
      expect(result.series.length).toBeGreaterThan(0)
      expect(result.warning).toMatch(/MASSIVE_API_KEY/)
    }
  })

  it('falls back to mock news when unfocused and focused', async () => {
    const latest = await loadNews(null)
    expect(latest.source).toBe('mock')
    expect(latest.items.length).toBeGreaterThan(0)

    const focused = await loadNews('2026-07-14')
    expect(focused.source).toBe('mock')
    expect(focused.focusedDate).toBe('2026-07-14')
    expect(focused.isFallback).toBe(false)
  })
})
