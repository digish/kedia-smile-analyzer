# Kedia SMILE Analyzer

Educational Vijay Kedia–style stock screener for **NSE** symbols. Paste a watchlist, tune factor weights, and get 0–100 scores plus a weighted **Growth Index**, sortable table, and Recharts radar/bar views.

> **Not investment advice.** Yahoo Finance data can be delayed or incomplete; scoring uses simplified public-fundamental heuristics.

## Use on iPhone (no Mac required)

1. Open the **hosted HTTPS app** in Safari (production deploy — not your laptop).
   - **Cursor Apps (recommended):** confirm the pending publish for slug **`kedia-smile`** in Cursor, choose **Public** access, and use the HTTPS URL from the publish dialog (pattern like `https://<your-slug>.<apps-host>`).
   - **Render (alternative):** connect this GitHub repo as a [Blueprint](https://render.com/docs/blueprint-spec) using `render.yaml` (free web service, `npm run build` + `npm start`).
2. Tap **Analyze watchlist**, then **Share → Add to Home Screen** for a full-screen PWA icon.
3. Works on cellular or any Wi‑Fi — no dev server or Mac required.

The React UI calls same-origin `/api/analyze`. On **Cursor Apps**, routes live in `app/api/**/route.ts`; `npm start` serves the same API locally and on Render.

## Quick start (developers)

```bash
npm install
npm run dev
```

- Web UI: [http://localhost:5173](http://localhost:5173)
- API: `http://localhost:3001` (Vite proxies `/api` → `:3001` in dev)

Production (single process, UI + API):

```bash
npm run build
npm start
```

Demo symbols: `RELIANCE`, `TITAN`, `DIXON`, `PERSISTENT`, `CYIENT`.

## Mobile layout & PWA

- Responsive layout from ~390px width: card stack for results, 44px touch targets, safe-area padding (`env(safe-area-inset-*)`).
- iOS meta: `viewport-fit=cover`, `apple-mobile-web-app-capable`, `theme-color`, `apple-touch-icon`.
- **PWA:** `vite-plugin-pwa` ships `manifest.webmanifest`, service worker, and icons (`public/pwa-192.png`, `pwa-512.png`).

### Optional: test on a phone over LAN (dev only)

`vite.config.ts` sets `server.host: true`. With `npm run dev`, open `http://<laptop-lan-ip>:5173` on the same Wi‑Fi (API proxied through Vite). Not needed for the hosted app above.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Concurrent API + Vite dev servers |
| `npm run build` | Typecheck + production UI build (PWA assets) |
| `npm start` | Production server: static `dist/` + `/api` |
| `npm run preview` | Vite preview (UI only; use `npm start` for API) |
| `npm run start:api` | Express API only |

## Data source

- **[yahoo-finance2](https://github.com/gadicc/yahoo-finance2)** `quoteSummary` for tickers suffixed with `.NS`.
- Market cap shown in **₹ crore** (INR `/ 1e7`).

## Factor frameworks (heuristic)

Each factor returns sub-scores averaged to **0–100**:

| Factor | Intent |
|--------|--------|
| **SMILE** | Small/mid cap sweet spot, ROE/ROCE experience, margins & leverage (integrity), low D/E, operating edge |
| **RISE** | Revenue & earnings growth, industry margins, mid-cap scalability, forward visibility |
| **KPC** | ROCE/ROA knowledge, insider/promoter passion, growth + measured beta courage |
| **3-Tier Mgmt** | Promoter %, professional execution (ROE, liquidity), insider/board depth |
| **Story vs ₹** | Growth narrative vs trailing P/E, P/S, PEG |
| **Animal Instinct** | 52-week range position, insider %, volume liquidity |

**Growth Index** = weighted sum of the six factor scores (weights normalize in the UI).

## Project layout

- `server/` — Express API (+ serves `dist/` in production)
- `src/scoring/` — Pure scoring functions (shared with API)
- `src/components/` — React UI
- `shared/types.ts` — Shared TypeScript types

## Limitations

- No live NSE/BSE filings parser; promoter holding uses Yahoo insider % proxy.
- Missing fields score neutrally (~40–45) rather than failing the row.
- Rate limits / blocks from Yahoo may cause sparse metrics.

## License

MIT