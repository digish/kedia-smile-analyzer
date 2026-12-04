import type { ScoredStock, Weights } from '../shared/types.ts';
import { DEFAULT_WEIGHTS } from '../shared/types.ts';
import { scoreStocks } from '../shared/scoring/index.ts';
import { fetchMany } from './fetchStock.ts';

export type AnalyzeBody = { symbols?: string[]; weights?: Weights };

export class AnalyzeError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function runAnalyze(
  body: AnalyzeBody,
): Promise<{ results: ScoredStock[]; weights: Weights }> {
  const symbols = Array.isArray(body.symbols) ? body.symbols : [];
  const weights: Weights = { ...DEFAULT_WEIGHTS, ...body.weights };

  if (symbols.length === 0) {
    throw new AnalyzeError(400, 'symbols required');
  }
  if (symbols.length > 25) {
    throw new AnalyzeError(400, 'max 25 symbols per request');
  }

  const metrics = await fetchMany(symbols);
  const results = scoreStocks(metrics, weights);
  return { results, weights };
}