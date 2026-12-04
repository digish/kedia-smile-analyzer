import type { RawStockMetrics } from '../shared/types.ts';
import { fetchChartMeta } from './yahooChart.ts';
import { yahooQuoteSummary } from './yahooSession.ts';

const QUOTE_MODULES = [
  'price',
  'summaryProfile',
  'summaryDetail',
  'defaultKeyStatistics',
  'financialData',
] as const;

type YahooRaw = { raw?: number };
type YahooField = { raw?: number | null };

function toNseSymbol(raw: string): string {
  const cleaned = raw.trim().toUpperCase().replace(/\.(NS|BO)$/i, '');
  return `${cleaned}.NS`;
}

function pct(value: number | undefined | null): number | null {
  if (value == null || Number.isNaN(value)) return null;
  return value * 100;
}

function num(value: number | undefined | null): number | null {
  if (value == null || Number.isNaN(value)) return null;
  return value;
}

function marketCapCr(marketCap: number | undefined | null, currency?: string): number | null {
  if (marketCap == null) return null;
  if (currency === 'INR' || currency == null) return marketCap / 1e7;
  return marketCap / 1e7;
}

function readRaw(field: YahooField | YahooRaw | undefined): number | undefined {
  if (field == null || typeof field !== 'object') return undefined;
  const raw = (field as YahooRaw).raw;
  return raw == null ? undefined : raw;
}

export async function fetchStockMetrics(symbol: string): Promise<RawStockMetrics> {
  const nse = toNseSymbol(symbol);
  const baseSymbol = nse.replace(/\.NS$/, '');

  try {
    const chartMeta = await fetchChartMeta(nse);
    const result = await yahooQuoteSummary(nse, [...QUOTE_MODULES]);
    if (!result && !chartMeta) return emptyMetrics(baseSymbol);
    if (!result) {
      return {
        ...emptyMetrics(baseSymbol),
        name:
          (chartMeta as { longName?: string; shortName?: string } | null)?.longName ??
          (chartMeta as { shortName?: string } | null)?.shortName ??
          baseSymbol,
        currency: chartMeta?.currency ?? 'INR',
        exchange: chartMeta?.exchangeName ?? chartMeta?.fullExchangeName ?? 'NSE',
        currentPrice: chartMeta?.regularMarketPrice ?? null,
        fiftyTwoWeekHigh: chartMeta?.fiftyTwoWeekHigh ?? null,
        fiftyTwoWeekLow: chartMeta?.fiftyTwoWeekLow ?? null,
      };
    }

    const profile = result.summaryProfile as Record<string, unknown> | undefined;
    const detail = result.summaryDetail as Record<string, YahooField> | undefined;
    const stats = result.defaultKeyStatistics as Record<string, YahooField> | undefined;
    const fin = result.financialData as Record<string, YahooField> | undefined;
    const price = result.price as Record<string, YahooField & { currency?: string }> | undefined;

    const currency =
      (price?.currency as string | undefined) ??
      (profile?.currency as string | undefined) ??
      'INR';

    return {
      symbol: baseSymbol,
      name:
        (price?.shortName as string | undefined) ??
        (price?.longName as string | undefined) ??
        baseSymbol,
      currency,
      exchange:
        (price?.exchangeName as string | undefined) ??
        (profile?.exchange as string | undefined) ??
        'NSE',
      sector: (profile?.sector as string | undefined) ?? '—',
      industry: (profile?.industry as string | undefined) ?? '—',
      marketCapCr: marketCapCr(
        num(
          readRaw(detail?.marketCap) ??
            readRaw(stats?.marketCap) ??
            readRaw(price?.marketCap),
        ),
        currency,
      ),
      debtToEquity: num(readRaw(fin?.debtToEquity) ?? readRaw(stats?.debtToEquity)),
      currentRatio: num(readRaw(stats?.currentRatio) ?? readRaw(fin?.currentRatio)),
      returnOnEquity: pct(readRaw(stats?.returnOnEquity) ?? readRaw(fin?.returnOnEquity)),
      returnOnAssets: pct(readRaw(stats?.returnOnAssets)),
      roceProxy: pct(readRaw(fin?.returnOnEquity) ?? readRaw(stats?.returnOnEquity)),
      profitMargin: pct(readRaw(fin?.profitMargins) ?? readRaw(stats?.profitMargins)),
      operatingMargin: pct(readRaw(fin?.operatingMargins) ?? readRaw(stats?.operatingMargins)),
      revenueGrowth: pct(readRaw(fin?.revenueGrowth)),
      earningsGrowth: pct(
        readRaw(fin?.earningsGrowth) ?? readRaw(stats?.earningsQuarterlyGrowth),
      ),
      trailingPe: num(readRaw(detail?.trailingPE) ?? readRaw(stats?.trailingPE)),
      forwardPe: num(readRaw(detail?.forwardPE) ?? readRaw(stats?.forwardPE)),
      pegRatio: num(readRaw(stats?.pegRatio)),
      priceToBook: num(readRaw(detail?.priceToBook) ?? readRaw(stats?.priceToBook)),
      priceToSales: num(
        readRaw(detail?.priceToSalesTrailing12Months) ??
          readRaw(stats?.priceToSalesTrailing12Months),
      ),
      promoterHoldingPct: pct(readRaw(stats?.heldPercentInsiders)),
      insiderHoldingPct: pct(readRaw(stats?.heldPercentInsiders)),
      fiftyTwoWeekHigh:
        num(readRaw(detail?.fiftyTwoWeekHigh) ?? readRaw(price?.fiftyTwoWeekHigh)) ??
        chartMeta?.fiftyTwoWeekHigh ??
        null,
      fiftyTwoWeekLow:
        num(readRaw(detail?.fiftyTwoWeekLow) ?? readRaw(price?.fiftyTwoWeekLow)) ??
        chartMeta?.fiftyTwoWeekLow ??
        null,
      currentPrice:
        num(readRaw(price?.regularMarketPrice) ?? readRaw(detail?.regularMarketPrice)) ??
        chartMeta?.regularMarketPrice ??
        null,
      avgVolume: num(
        readRaw(detail?.averageVolume) ?? readRaw(price?.averageDailyVolume10Day),
      ),
      beta: num(readRaw(detail?.beta) ?? readRaw(stats?.beta)),
      fetchedAt: new Date().toISOString(),
    };
  } catch {
    return emptyMetrics(baseSymbol);
  }
}

function emptyMetrics(baseSymbol: string): RawStockMetrics {
  return {
    symbol: baseSymbol,
    name: baseSymbol,
    currency: 'INR',
    exchange: 'NSE',
    sector: '—',
    industry: '—',
    marketCapCr: null,
    debtToEquity: null,
    currentRatio: null,
    returnOnEquity: null,
    returnOnAssets: null,
    roceProxy: null,
    profitMargin: null,
    operatingMargin: null,
    revenueGrowth: null,
    earningsGrowth: null,
    trailingPe: null,
    forwardPe: null,
    pegRatio: null,
    priceToBook: null,
    priceToSales: null,
    promoterHoldingPct: null,
    insiderHoldingPct: null,
    fiftyTwoWeekHigh: null,
    fiftyTwoWeekLow: null,
    currentPrice: null,
    avgVolume: null,
    beta: null,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fetchMany(symbols: string[]): Promise<RawStockMetrics[]> {
  const unique = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  return Promise.all(unique.map((s) => fetchStockMetrics(s)));
}