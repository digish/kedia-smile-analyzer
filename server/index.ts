import cors from 'cors';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ScoredStock, Weights } from '../shared/types.ts';
import { DEFAULT_WEIGHTS } from '../shared/types.ts';
import { fetchMany } from './fetchStock.ts';
import { scoreStocks } from '../src/scoring/index.ts';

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

app.post('/api/analyze', async (req, res) => {
  const body = req.body as { symbols?: string[]; weights?: Weights };
  const symbols = Array.isArray(body.symbols) ? body.symbols : [];
  const weights: Weights = { ...DEFAULT_WEIGHTS, ...body.weights };

  if (symbols.length === 0) {
    res.status(400).json({ error: 'symbols required' });
    return;
  }

  if (symbols.length > 25) {
    res.status(400).json({ error: 'max 25 symbols per request' });
    return;
  }

  try {
    const metrics = await fetchMany(symbols);
    const scored: ScoredStock[] = scoreStocks(metrics, weights);
    res.json({ results: scored, weights });
  } catch (err) {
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