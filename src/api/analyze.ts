import type { ScoredStock, Weights } from '../../shared/types.ts';

export interface AnalyzeResponse {
  results: ScoredStock[];
  weights: Weights;
}

export async function analyzeSymbols(
  symbols: string[],
  weights: Weights,
): Promise<AnalyzeResponse> {
  const res = await fetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ symbols, weights }),
  });

  if (!res.ok) {
    const requestId = res.headers.get('x-request-id');
    const err = (await res.json().catch(() => ({}))) as {
      error?: string;
      requestId?: string;
      debug?: string;
    };
    const id = err.requestId ?? requestId;
    const base = err.error ?? `Request failed (${res.status})`;
    const detail =
      res.status === 404
        ? `${base} — API route missing on host; republish app or hard-refresh to clear PWA cache`
        : err.debug
          ? `${base} (${err.debug})`
          : base;
    throw new Error(id ? `${detail} [${id}]` : detail);
  }

  return res.json() as Promise<AnalyzeResponse>;
}
