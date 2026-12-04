const USER_AGENT =
  'Mozilla/5.0 (compatible; KediaSmile/1.0; +https://github.com/digish/kedia-smile-analyzer)';

export type ChartMeta = {
  currency?: string;
  symbol?: string;
  exchangeName?: string;
  fullExchangeName?: string;
  regularMarketPrice?: number;
  fiftyTwoWeekHigh?: number;
  fiftyTwoWeekLow?: number;
};

export async function fetchChartMeta(symbol: string): Promise<ChartMeta | null> {
  const url = `https://query2.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
  const res = await fetch(url, {
    headers: { 'User-Agent': USER_AGENT, accept: 'application/json' },
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    chart?: { result?: Array<{ meta?: ChartMeta }> };
  };
  return json.chart?.result?.[0]?.meta ?? null;
}