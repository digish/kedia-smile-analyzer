import { AnalyzeError, runAnalyze } from '../../../server/analyzeRequest.ts';
import { apiError, apiJson, beginApiRequest, logApi } from '../../lib/apiLog.ts';

export async function GET(request: Request) {
  const ctx = beginApiRequest(request, 'analyze');
  logApi(ctx, 'analyze_probe', { note: 'use POST with JSON body' });
  return apiJson(ctx, {
    analyzeRoute: true,
    methods: ['POST'],
    example: { symbols: ['RELIANCE'], weights: {} },
  });
}

export async function POST(request: Request) {
  const ctx = beginApiRequest(request, 'analyze');
  try {
    const body = (await request.json()) as Parameters<typeof runAnalyze>[0];
    const symbols = Array.isArray(body.symbols) ? body.symbols : [];
    logApi(ctx, 'analyze_start', { symbolCount: symbols.length });

    const data = await runAnalyze(body);
    logApi(ctx, 'analyze_ok', { symbolCount: symbols.length, resultCount: data.results.length });
    return apiJson(ctx, data);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      return apiError(ctx, err.status, err.message, { err });
    }
    const message = err instanceof Error ? err.message : 'analyze failed';
    return apiError(ctx, 500, message, {
      err,
      debug: err instanceof Error ? err.message : String(err),
    });
  }
}