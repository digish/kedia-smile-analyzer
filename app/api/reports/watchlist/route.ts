import { WATCHLIST_REPORT_HTML } from '../../../../shared/watchlistReportHtml.ts';
import { beginApiRequest, logApi } from '../../../lib/apiLog.ts';

/** Serves the static watchlist report on Cursor Apps (edge route). */
export async function GET(request: Request) {
  const ctx = beginApiRequest(request, 'reports-watchlist');
  logApi(ctx, 'reports_watchlist_ok');
  return new Response(WATCHLIST_REPORT_HTML, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'x-request-id': ctx.requestId,
    },
  });
}