import { AnalyzeError, runAnalyze } from '../../../server/analyzeRequest.ts';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Parameters<typeof runAnalyze>[0];
    const data = await runAnalyze(body);
    return Response.json(data);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    const message = err instanceof Error ? err.message : 'analyze failed';
    return Response.json({ error: message }, { status: 500 });
  }
}