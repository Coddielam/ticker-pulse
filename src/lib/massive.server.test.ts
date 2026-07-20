import { describe, expect, it } from 'vitest'
import { INTERVALS } from '../data/ticker'
import { loadNews, loadSeries, searchTickers } from './massive.server'

describe('massive loaders without API key', () => {
  it('falls back to mock price series for every interval', async () => {
    for (const interval of INTERVALS) {
      const result = await loadSeries('NVDA', interval)
      expect(result.source).toBe('mock')
      expect(result.series.length).toBeGreaterThan(0)
      expect(result.warning).toMatch(/MASSIVE_API_KEY/)
    }
  })

  it('falls back to mock news for a concrete date', async () => {
    const focused = await loadNews('NVDA', '2026-07-14')
    expect(focused.source).toBe('mock')
    expect(focused.focusedDate).toBe('2026-07-14')
    expect(focused.isFallback).toBe(false)
  })

  it('searches mock tickers by symbol or name', async () => {
    const bySymbol = await searchTickers('nvda')
    expect(bySymbol.source).toBe('mock')
    expect(bySymbol.results.some((hit) => hit.ticker === 'NVDA')).toBe(true)

    const byName = await searchTickers('apple')
    expect(byName.results.some((hit) => hit.ticker === 'AAPL')).toBe(true)
  })
})
