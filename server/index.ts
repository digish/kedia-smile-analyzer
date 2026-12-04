import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_META } from '../shared/buildMeta.ts';
import { AnalyzeError, runAnalyze } from '../shared/analyze/runAnalyze.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProd = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'kedia-smile-analyzer',
    analyzeRoute: true,
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
});

app.get('/api/debug', (_req, res) => {
  res.json({
    ok: true,
    service: 'kedia-smile-analyzer',
    analyzeRoute: true,
    routes: ['GET /api/health', 'GET /api/version', 'GET /api/debug', 'POST /api/analyze'],
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
});

app.get('/api/version', (_req, res) => {
  res.json({
    version: BUILD_META.version,
    buildNumber: BUILD_META.buildNumber,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
});

app.post('/api/analyze', async (req, res) => {
  const requestId = crypto.randomUUID();
  res.setHeader('x-request-id', requestId);
  const symbols = Array.isArray(req.body?.symbols) ? req.body.symbols : [];
  console.log(
    JSON.stringify({
      event: 'analyze_start',
      requestId,
      route: 'analyze',
      method: 'POST',
      path: '/api/analyze',
      symbolCount: symbols.length,
      ts: new Date().toISOString(),
    }),
  );
  try {
    const data = await runAnalyze(req.body);
    console.log(
      JSON.stringify({
        event: 'analyze_ok',
        requestId,
        symbolCount: symbols.length,
        resultCount: data.results.length,
        ts: new Date().toISOString(),
      }),
    );
    res.json(data);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      res.status(err.status).json({ error: err.message, requestId });
      return;
    }
    const message = err instanceof Error ? err.message : 'analyze failed';
    console.log(
      JSON.stringify({
        event: 'api_error',
        requestId,
        status: 500,
        error: message,
        ts: new Date().toISOString(),
      }),
    );
    res.status(500).json({
      error: message,
      requestId,
      debug: err instanceof Error ? err.message : String(err),
    });
  }
});

if (isProd) {
  const immutableAsset = /\.[a-f0-9]{8}\.(js|css)$/i;
  app.use(
    express.static(distDir, {
      index: false,
      etag: true,
      setHeaders(res, filePath) {
        if (immutableAsset.test(filePath) || filePath.includes(`${path.sep}assets${path.sep}`)) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          return;
        }
        if (filePath.endsWith('index.html') || filePath.endsWith('manifest.webmanifest')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        }
      },
    }),
  );
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(
    isProd
      ? `Kedia app listening on http://0.0.0.0:${PORT}`
      : `API listening on http://localhost:${PORT}`,
  );
});