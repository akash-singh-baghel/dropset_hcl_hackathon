import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { applicationsRouter } from './routes/applications.js';

const CLIENT_DIST = fileURLToPath(new URL('../client/dist', import.meta.url));

export function createApp({ embedder, llm = null, now } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY' });
    next();
  });
  app.use(express.json({ limit: '20kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, ai: llm ? llm.name : 'template' }));
  app.use('/api', applicationsRouter({ embedder, llm, now }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  if (existsSync(CLIENT_DIST)) {
    app.use(express.static(CLIENT_DIST));
    app.get('*', (_req, res) => res.sendFile('index.html', { root: CLIENT_DIST }));
  }

  // Malformed JSON and anything unexpected: a safe message, never a stack trace.
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON' });
    if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large' });
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });
  return app;
}
