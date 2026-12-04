/**
 * Worker-side SMILE watchlist run — uses shared/analyze (not API route).
 * Writes public/reports/watchlist.html for static hosting via Vite.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { fetchStockMetrics } from '../shared/analyze/fetchStock.ts';
import { scoreStocks } from '../shared/scoring/index.ts';
import {
  DEFAULT_WEIGHTS,
  FACTOR_LABELS,
  type FactorKey,
  type RawStockMetrics,
  type ScoredStock,
} from '../shared/types.ts';

const WATCHLIST = [
  'RELIANCE',
  'TITAN',
  'SHRIRAMFIN',
  'JSWINFRA',
  'GROWW',
  'TATACONSUM',
  'NSE',
  'TATAPOWER',
  'SWARAJENG',
  'ADANIPORTS',
  'TATASTEEL',
  'JPL',
  'INDIGO',
  'ADANIENT',
  'SUNPHARMA',
  'ASHOKLEY',
  'MARUTI',
  'UNOMINDA',
  'SBIN',
  'HBLENGINE',
  'WAAREEENER',
  'ICICIBANK',
  'CDSL',
  'MCX',
  'DMART',
  'BAJFINANCE',
  'ABB',
  'ATHERENERG',
  'LT',
  'HDFCBANK',
  'BSE',
] as const;

const DELAY_MS = 800;
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2500;

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_HTML = join(__dirname, '../public/reports/watchlist.html');
const OUT_HTML_ROOT = join(__dirname, '../public/watchlist.html');
const OUT_EMBED = join(__dirname, '../shared/watchlistReportHtml.ts');
const OUT_SUMMARY = join(__dirname, '../public/reports/watchlist-summary.json');

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function isLikelyFetchFailure(m: RawStockMetrics): boolean {
  return (
    m.currentPrice == null &&
    m.marketCapCr == null &&
    m.trailingPe == null &&
    m.sector === '—'
  );
}

async function fetchWithRetry(symbol: string): Promise<RawStockMetrics> {
  let last = await fetchStockMetrics(symbol);
  if (!isLikelyFetchFailure(last)) return last;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    await sleep(RETRY_DELAY_MS * attempt);
    last = await fetchStockMetrics(symbol);
    if (!isLikelyFetchFailure(last)) return last;
  }
  return last;
}

function istRunLabel(): string {
  const fmt = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'long',
    timeStyle: 'short',
  });
  return fmt.format(new Date());
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtScore(n: number): string {
  return n.toFixed(1);
}

function buildHtml(
  rows: ScoredStock[],
  failures: string[],
  runLabel: string,
): string {
  const sorted = [...rows].sort((a, b) => b.growthIndex - a.growthIndex);
  const factorKeys = Object.keys(FACTOR_LABELS) as FactorKey[];
  const weightLines = factorKeys
    .map((k) => `${FACTOR_LABELS[k]} ${(DEFAULT_WEIGHTS[k] * 100).toFixed(0)}%`)
    .join(' · ');

  const failureBlock =
    failures.length > 0
      ? `<aside class="warn"><strong>Partial data:</strong> Yahoo fetch may have failed or returned empty fundamentals for: ${esc(failures.join(', '))}. Scores for those symbols use sparse inputs and may be unreliable.</aside>`
      : '';

  const tableRows = sorted
    .map((r, i) => {
      const fail = failures.includes(r.metrics.symbol);
      const rowClass = fail ? ' class="row-warn"' : '';
      const cells = factorKeys
        .map((k) => `<td>${fmtScore(r.factors[k])}</td>`)
        .join('');
      return `<tr${rowClass}>
        <td class="rank">${i + 1}</td>
        <td class="sym"><strong>${esc(r.metrics.symbol)}</strong><span class="name">${esc(r.metrics.name)}</span></td>
        <td class="gi">${fmtScore(r.growthIndex)}</td>
        ${cells}
      </tr>`;
    })
    .join('\n');

  const thFactors = factorKeys
    .map((k) => `<th scope="col">${esc(FACTOR_LABELS[k])}</th>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>Kedia SMILE Watchlist — ${esc(runLabel)} (IST)</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,600;0,9..40,700&display=swap" rel="stylesheet" />
  <style>
    :root {
      color-scheme: dark;
      --bg: #0f1419;
      --surface: #1a222d;
      --border: #2a3544;
      --text: #e8edf4;
      --muted: #94a3b8;
      --accent: #14b8a6;
      --warn-bg: #422006;
      --warn-text: #fde68a;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: 'DM Sans', system-ui, sans-serif;
      background: radial-gradient(ellipse at top, #1e293b 0%, var(--bg) 55%);
      color: var(--text);
      line-height: 1.5;
      padding: 1rem max(1rem, env(safe-area-inset-right)) 2.5rem max(1rem, env(safe-area-inset-left));
    }
    .wrap { max-width: 1200px; margin: 0 auto; }
    .eyebrow { margin: 0 0 0.25rem; font-size: 0.75rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--accent); }
    h1 { margin: 0; font-size: clamp(1.35rem, 4vw, 2rem); line-height: 1.2; }
    .meta { color: var(--muted); margin: 0.5rem 0 1rem; font-size: 0.95rem; }
    .weights { font-size: 0.85rem; color: var(--muted); margin-bottom: 1rem; }
    a.back { color: var(--accent); }
    .warn {
      background: var(--warn-bg);
      color: var(--warn-text);
      padding: 0.75rem 1rem;
      border-radius: 8px;
      margin-bottom: 1rem;
      font-size: 0.9rem;
    }
    .panel {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
  .scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.875rem;
    }
    th, td { padding: 0.65rem 0.5rem; text-align: right; border-bottom: 1px solid var(--border); white-space: nowrap; }
    th:first-child, td:first-child, th:nth-child(2), td:nth-child(2) { text-align: left; }
    th { color: var(--muted); font-weight: 600; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.04em; position: sticky; top: 0; background: var(--surface); }
    .rank { color: var(--muted); width: 2rem; }
    .sym .name { display: block; font-size: 0.75rem; color: var(--muted); font-weight: 400; max-width: 12rem; overflow: hidden; text-overflow: ellipsis; }
    .gi { font-weight: 700; color: var(--accent); }
    tr.row-warn { background: rgba(234, 179, 8, 0.06); }
    footer {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid var(--border);
      font-size: 0.8rem;
      color: var(--muted);
    }
    @media (max-width: 640px) {
      th, td { padding: 0.5rem 0.35rem; font-size: 0.8rem; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <p class="eyebrow">Static watchlist report</p>
    <h1>Kedia SMILE Watchlist</h1>
    <p class="meta">Run: <strong>${esc(runLabel)} IST</strong> · ${sorted.length} symbols · ranked by Growth Index</p>
    <p class="weights">Factor weights: ${esc(weightLines)}</p>
    <p><a class="back" href="/">← Back to analyzer</a></p>
    ${failureBlock}
    <section class="panel">
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">Symbol</th>
              <th scope="col">Growth</th>
              ${thFactors}
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </div>
    </section>
    <footer>
      <p>Educational Vijay Kedia–style screener. Not investment advice. Data via Yahoo Finance (delayed); methodology uses transparent heuristics on public fundamentals — verify before acting.</p>
      <p>Generated by Kedia SMILE Analyzer worker run. <a href="/">Live app</a></p>
    </footer>
  </div>
</body>
</html>`;
}

async function main(): Promise<void> {
  const unique = [...new Set(WATCHLIST.map((s) => s.trim().toUpperCase()))];
  const metrics: RawStockMetrics[] = [];

  console.log(`Fetching ${unique.length} symbols (delay ${DELAY_MS}ms, retries ${MAX_RETRIES})…`);

  for (let i = 0; i < unique.length; i++) {
    const sym = unique[i]!;
    process.stdout.write(`  [${i + 1}/${unique.length}] ${sym}…`);
    const m = await fetchWithRetry(sym);
    metrics.push(m);
    const bad = isLikelyFetchFailure(m);
    console.log(bad ? ' (sparse/empty)' : ' ok');
    if (i < unique.length - 1) await sleep(DELAY_MS);
  }

  const results = scoreStocks(metrics, DEFAULT_WEIGHTS);
  const failures = metrics.filter(isLikelyFetchFailure).map((m) => m.symbol);
  const runLabel = istRunLabel();
  const sorted = [...results].sort((a, b) => b.growthIndex - a.growthIndex);

  const html = buildHtml(results, failures, runLabel);
  await mkdir(dirname(OUT_HTML), { recursive: true });
  await writeFile(OUT_HTML, html, 'utf8');
  await writeFile(OUT_HTML_ROOT, html, 'utf8');
  await writeFile(
    OUT_EMBED,
    `/** Auto-generated by scripts/generate-watchlist-report.ts — do not edit. */\nexport const WATCHLIST_REPORT_HTML: string = ${JSON.stringify(html)};\n`,
    'utf8',
  );

  const summary = {
    runLabelIst: runLabel,
    symbolCount: unique.length,
    fetchFailures: failures,
    weights: DEFAULT_WEIGHTS,
    top5: sorted.slice(0, 5).map((r) => ({
      symbol: r.metrics.symbol,
      growthIndex: r.growthIndex,
      name: r.metrics.name,
    })),
  };
  await writeFile(OUT_SUMMARY, JSON.stringify(summary, null, 2), 'utf8');

  console.log('\nTop 5 by Growth Index:');
  for (const r of sorted.slice(0, 5)) {
    console.log(`  ${r.metrics.symbol}: ${r.growthIndex.toFixed(1)}`);
  }
  if (failures.length) {
    console.log('\nFetch failures / sparse:', failures.join(', '));
  }
  console.log(`\nWrote ${OUT_HTML}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});