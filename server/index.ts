import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUILD_META } from '../shared/buildMeta.ts';
import { AnalyzeError, runAnalyze } from './analyzeRequest.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, '..', 'dist');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const isProd = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'kedia-smile-analyzer' });
});

app.get('/api/version', (_req, res) => {
  res.json({
    version: BUILD_META.version,
    gitSha: BUILD_META.gitSha,
    builtAt: BUILD_META.builtAt,
  });
});

app.post('/api/analyze', async (req, res) => {
  try {
    const data = await runAnalyze(req.body);
    res.json(data);
  } catch (err) {
    if (err instanceof AnalyzeError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    const message = err instanceof Error ? err.message : 'analyze failed';
    res.status(500).json({ error: message });
  }
});

if (isProd) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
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