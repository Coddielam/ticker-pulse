import { describe, expect, it } from 'vitest'
import { getNewsForDate } from './ticker'

describe('getNewsForDate', () => {
  it('returns most recent news when there is no crosshair focus', () => {
    const result = getNewsForDate(null)
    expect(result.isFallback).toBe(true)
    expect(result.items.length).toBeGreaterThan(0)
    expect(result.focusedDate).toBe('2026-07-17')
  })

  it('returns exact-date stories when available', () => {
    const result = getNewsForDate('2026-07-14')
    expect(result.isFallback).toBe(false)
    expect(result.focusedDate).toBe('2026-07-14')
    expect(result.items.every((item) => item.date === '2026-07-14')).toBe(true)
  })

  it('falls back to the nearest prior coverage date', () => {
    const result = getNewsForDate('2026-07-12')
    expect(result.isFallback).toBe(true)
    expect(result.focusedDate).toBe('2026-07-10')
  })
})
