import { BUILD_META } from '../../../shared/buildMeta.ts';

export async function GET() {
  return Response.json({
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
}