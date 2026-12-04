import { BUILD_META } from '../../../shared/buildMeta.ts';
import { apiJson, beginApiRequest, logApi } from '../../lib/apiLog.ts';

export async function GET(request: Request) {
  const ctx = beginApiRequest(request, 'debug');
  logApi(ctx, 'debug_ok');
  return apiJson(ctx, {
    ok: true,
    service: 'kedia-smile-analyzer',
    analyzeRoute: true,
    routes: ['GET /api/health', 'GET /api/version', 'GET /api/debug', 'POST /api/analyze'],
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
}