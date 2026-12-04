import { BUILD_META } from '../../../shared/buildMeta.ts';
import { apiJson, beginApiRequest, logApi } from '../../lib/apiLog.ts';

export async function GET(request: Request) {
  const ctx = beginApiRequest(request, 'health');
  logApi(ctx, 'health_ok');
  return apiJson(ctx, {
    ok: true,
    service: 'kedia-smile-analyzer',
    analyzeRoute: true,
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
}