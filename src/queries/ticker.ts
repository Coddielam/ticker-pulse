import { queryOptions } from '@tanstack/react-query'
import type { TimeInterval } from '#/data/ticker'
import {
  getTickerDetails,
  getTickerNews,
  getTickerSeries,
  searchTickerSymbols,
} from '#/server/ticker.functions'

export const tickerDetailsQueryOptions = (ticker: string) =>
  queryOptions({
    queryKey: ['ticker', ticker, 'details'] as const,
    queryFn: () => getTickerDetails({ data: { ticker } }),
  })

export const tickerSeriesQueryOptions = (
  ticker: string,
  interval: TimeInterval,
) =>
  queryOptions({
    queryKey: ['ticker', ticker, 'series', interval] as const,
    queryFn: () => getTickerSeries({ data: { ticker, interval } }),
  })

export const tickerNewsQueryOptions = (ticker: string, date: string) =>
  queryOptions({
    queryKey: ['ticker', ticker, 'news', date] as const,
    queryFn: () => getTickerNews({ data: { ticker, date } }),
  })

export const tickerSearchQueryOptions = (query: string) =>
  queryOptions({
    queryKey: ['ticker-search', query] as const,
    queryFn: () => searchTickerSymbols({ data: { query } }),
    enabled: query.trim().length > 0,
  })
