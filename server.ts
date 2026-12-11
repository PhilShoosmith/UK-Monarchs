import fs from 'fs';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateMonarchHistory,
  translateMonarchText,
  isGeminiConfigured,
  extractErrorInfo,
} from './lib/geminiServer.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevMode = process.argv.includes('--dev');
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Allow cross-origin requests to /api/* for remote frontends and mobile wrappers
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      apiKeyConfigured: isGeminiConfigured(),
    });
  });

  app.post('/api/monarch/learn-more', async (req: Request, res: Response) => {
    try {
      const monarchName =
        typeof req.body?.monarchName === 'string' ? req.body.monarchName.trim() : '';
      const targetLanguage =
        typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
          ? req.body.targetLanguage.trim()
          : 'English';

      if (!monarchName) {
        res.status(400).json({ error: 'monarchName is required.' });
        return;
      }

      const result = await generateMonarchHistory(monarchName, targetLanguage);
      res.json(result);
    } catch (error: unknown) {
      console.error('Error in /api/monarch/learn-more:', error);
      const { status, message } = extractErrorInfo(
        error,
        'Failed to fetch monarch history.'
      );
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/monarch/translate', async (req: Request, res: Response) => {
    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      const targetLanguage =
        typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
          ? req.body.targetLanguage.trim()
          : 'English';

      if (!text) {
        res.status(400).json({ error: 'text is required.' });
        return;
      }

      const result = await translateMonarchText(text, targetLanguage);
      res.json(result);
    } catch (error: unknown) {
      console.error('Error in /api/monarch/translate:', error);
      const { status, message } = extractErrorInfo(
        error,
        'Failed to translate content.'
      );
      res.status(status).json({ error: message });
    }
  });

  app.all('/api/{*splat}', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const shouldUseViteDev = isDevMode || !fs.existsSync(distIndexPath);

  if (shouldUseViteDev) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      if (fs.existsSync(distIndexPath)) {
        app.use(express.static(distPath));
        app.get('/{*splat}', (_req: Request, res: Response) => {
          res.sendFile(distIndexPath);
        });
      } else {
        throw err;
      }
    }
  } else {
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(distIndexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://0.0.0.0:${PORT} (${shouldUseViteDev ? 'dev' : 'production'})`
    );
  });
}

startServer();
