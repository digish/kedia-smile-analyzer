# Deploy on Cursor Apps (iPhone / public HTTPS)

Vite builds the UI (`dist/`). **Cursor Apps** serves that static output and runs server routes from `app/api/**/route.ts` (for example `POST /api/analyze`). Handlers must be **edge-compatible** (Web `fetch` only) and should import shared code from `shared/` (not `server/` — Express-only). Analyze logic lives in `shared/analyze/`; Yahoo fetch is there too. Local dev and Render use Express (`npm start`), which mirrors the same `/api` paths.

After publish, signed-in smoke tests: `GET /api/analyze` → `{"ok":true,"analyzeRoute":true}`; `GET /api/debug` → JSON with `buildNumber` and `gitSha`; `POST /api/analyze` with symbols → 200 scores. Static watchlist report: `/watchlist.html` or `GET /api/reports/watchlist` (same HTML; useful if subdirectory static paths are rewritten). Footer shows `v1.0.0 · build N · <sha> · built …` when `scripts/write-build-meta.mjs` ran (also from the Vite `buildStart` hook on `vite build` only).

**Build number:** `build-number.json` in the repo root holds a monotonic counter. It increments once per production `vite build` (Vite `buildStart` with `--increment`), not on `npm run dev` / HMR. CI may override via `GITHUB_RUN_NUMBER`, `BUILD_NUMBER`, or `CI_BUILD_NUMBER` without touching the file.

## What you need

- A **Cloud Agent** run that built this repo (not local-only Agent).
- **No Mac required** — confirm publish from **Cursor on iPhone**, iPad, or desktop browser at [cursor.com](https://cursor.com).

## Publish or republish

1. Open the agent run that proposed the app (see your Project **smile_analysis** thread or [cursor.com/agents](https://cursor.com/agents)).
2. Find **Publish**:
   - **App pill** or **Unpublished** card for slug **`kedia-smile`** at the top of that agent chat, or
   - **Publish** on the preview tray after the agent finishes, or
   - **Desktop Cursor** → same agent chat (mobile web sometimes hides the card — try desktop or wider browser).
3. In the **Publish App** dialog:
   - Slug: **`kedia-smile`** (edit only if this name is taken).
   - Access: **Public** (anyone with the link; needed for iPhone without Cursor sign-in every visit). **Private** apps show a Cursor sign-in gate first — open **Publish settings** and switch to Public if links fail on phone Safari.
   - Accept **publishing terms** in the dialog (required once).
4. Wait for security checks. If they fail, fix the listed issues in the repo, push to `main`, and ask the agent to **republish**.

### If you do not see Publish

- Sign in as the **repo owner** (the account that started the Cloud Agent).
- **Dismiss** an old pending proposal if the UI offers it, then message the agent: **republish**.
- Update the Cursor app; terms must appear in the publish dialog (update Cursor if they do not).
- Try **desktop** Cursor or a desktop browser on [cursor.com/agents](https://cursor.com/agents) — the publish card is easier to find than on a narrow phone layout.

The agent **cannot** click Publish for you. The **HTTPS URL** is shown only after you confirm publish — do not use guessed links.

### Footer still shows an old build after Publish

Confirming Publish ships the **proposal’s commit**, not necessarily the latest `main` if an older card was pending. Dismiss stale proposals, ensure `main` is merged, then republish **once** from a fresh agent `publish-app` call.

The footer prefers **Live ·** text from `GET /api/version` (always fresh on the server). If you see a yellow banner, Safari or a Home Screen shortcut is caching an old JS shell — refresh or clear site data (see below). View page source for `<meta name="x-kedia-deploy" …>` on the live HTML shell.

## Use on iPhone after publish

1. Open the **HTTPS URL** from the publish success message in **Safari**.
2. Tap **Analyze watchlist** (needs network for Yahoo data).
3. **Share → Add to Home Screen** for the PWA icon.

## Developer checks before publish

```bash
npm install
npm run build
npm start
# http://localhost:3001 — UI and /api/health
```

## Alternative: Render

See `render.yaml` in the repo root for a free Render web service (GitHub Blueprint). Use this if you prefer not to use Cursor Apps.