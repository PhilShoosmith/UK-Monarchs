import fs from 'fs';
import http from 'http';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateMonarchHistory,
  streamMonarchHistory,
  translateMonarchText,
  translateMonarchTextsBatch,
  isGeminiConfigured,
  extractErrorInfo,
} from './lib/geminiServer.ts';
import {
  DEFAULT_CANONICAL_FALLBACK,
  buildRobotsTxt,
  buildSitemapXml,
  extractLangFromPath,
  injectSeoIntoHtml,
  normalizeSeoLang,
} from './lib/seoConfig.ts';
import type { SupportedSeoLang } from './lib/seoConfig.ts';

function resolveBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured;
  }
  const forwardedProto = (req.headers['x-forwarded-proto'] as string | undefined)
    ?.split(',')[0]
    ?.trim();
  const proto = forwardedProto || req.protocol || 'http';
  const forwardedHost = (req.headers['x-forwarded-host'] as string | undefined)
    ?.split(',')[0]
    ?.trim();
  const host = forwardedHost || req.get('host');
  if (host) {
    return `${proto}://${host}`;
  }
  return DEFAULT_CANONICAL_FALLBACK;
}

function resolveRequestedSeoLang(req: Request): SupportedSeoLang {
  const pathLang = extractLangFromPath(req.path);
  if (pathLang) return pathLang;
  if (typeof req.query.lang === 'string' && req.query.lang.trim()) {
    return normalizeSeoLang(req.query.lang);
  }
  return 'en';
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDevMode = process.argv.includes('--dev');
const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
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
    const monarchName =
      typeof req.body?.monarchName === 'string' ? req.body.monarchName.trim() : '';
    const targetLanguage =
      typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
        ? req.body.targetLanguage.trim()
        : 'English';
    const wantsStream =
      req.body?.stream === true ||
      (req.headers.accept || '').includes('text/event-stream');

    if (!monarchName) {
      res.status(400).json({ error: 'monarchName is required.' });
      return;
    }

    if (wantsStream) {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders();

      const abortController = new AbortController();
      const handleClose = () => {
        if (!res.writableEnded) {
          abortController.abort();
        }
      };
      res.on('close', handleClose);

      const writeEvent = (event: string, data: unknown) => {
        if (res.writableEnded || abortController.signal.aborted) return;
        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      try {
        await streamMonarchHistory(monarchName, targetLanguage, {
          signal: abortController.signal,
          onChunk: (text) => writeEvent('chunk', { text }),
          onSources: (sources) => writeEvent('sources', { sources }),
          onDone: (info) => writeEvent('done', info),
        });
      } catch (error: unknown) {
        if (!abortController.signal.aborted) {
          console.error('Error streaming /api/monarch/learn-more:', error);
          const { message } = extractErrorInfo(
            error,
            'Failed to fetch monarch history.'
          );
          writeEvent('error', { error: message });
        }
      } finally {
        res.off('close', handleClose);
        if (!res.writableEnded) {
          res.end();
        }
      }
      return;
    }

    try {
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
      const targetLanguage =
        typeof req.body?.targetLanguage === 'string' && req.body.targetLanguage.trim()
          ? req.body.targetLanguage.trim()
          : 'English';

      if (Array.isArray(req.body?.texts)) {
        const texts = req.body.texts.filter(
          (item: unknown): item is string => typeof item === 'string' && item.trim().length > 0
        );
        if (texts.length === 0) {
          res.json({ translations: {}, cachedCount: 0 });
          return;
        }
        const result = await translateMonarchTextsBatch(texts, targetLanguage);
        res.json(result);
        return;
      }

      const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
      if (!text) {
        res.status(400).json({ error: 'text or texts is required.' });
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

  app.get('/robots.txt', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(resolveBaseUrl(req)));
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml(resolveBaseUrl(req)));
  });

  const distPath = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distPath, 'index.html');
  const sourceIndexPath = path.resolve(__dirname, 'index.html');
  const shouldUseViteDev = isDevMode || !fs.existsSync(distIndexPath);

  const isHtmlPageRoute = (pathname: string): boolean => {
    if (pathname === '/' || pathname === '/index.html') return true;
    if (/^\/(en|fr|es|zh|hi|ar|ja)\/?$/i.test(pathname)) return true;
    return false;
  };

  const serveStaticDist = () => {
    let cachedDistHtml = '';
    const getDistHtml = () => {
      if (!cachedDistHtml && fs.existsSync(distIndexPath)) {
        cachedDistHtml = fs.readFileSync(distIndexPath, 'utf8');
      }
      return cachedDistHtml;
    };

    app.get(
      ['/', '/index.html', '/en', '/en/', '/fr', '/fr/', '/es', '/es/', '/zh', '/zh/', '/hi', '/hi/', '/ar', '/ar/', '/ja', '/ja/'],
      (req: Request, res: Response) => {
        const lang = resolveRequestedSeoLang(req);
        const html = injectSeoIntoHtml(getDistHtml(), lang, resolveBaseUrl(req));
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(html);
      }
    );

    app.use(
      express.static(distPath, {
        index: false,
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.webmanifest') ||
            normalized.endsWith('/index.html')
          ) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('/{*splat}', (req: Request, res: Response) => {
      const lang = resolveRequestedSeoLang(req);
      const html = injectSeoIntoHtml(getDistHtml(), lang, resolveBaseUrl(req));
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(html);
    });
  };

  if (shouldUseViteDev) {
    // Ensure dev HTML responses are never served stale from browser HTTP cache
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method === 'GET' && (req.path === '/' || req.path === '/index.html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
      next();
    });

    // Clear any previously installed dev/prod service worker that might serve stale or broken responses
    app.get(['/dev-sw.js', '/sw.js'], (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Service-Worker-Allowed', '/');
      res.setHeader('Clear-Site-Data', '"cache", "storage"');
      res.send(`
        self.addEventListener('install', () => {
          self.skipWaiting();
        });
        self.addEventListener('activate', (event) => {
          event.waitUntil((async () => {
            try {
              await self.clients.claim();
            } catch (_) {}
            try {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k)));
            } catch (_) {}
            let clients = [];
            try {
              clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
            } catch (_) {}
            for (const client of clients) {
              try {
                if ('navigate' in client) {
                  await client.navigate(client.url);
                }
              } catch (_) {}
            }
            try {
              await self.registration.unregister();
            } catch (_) {}
          })());
        });
      `);
    });

    // If a stale cached HTML or old SW requests legacy PWA or prod bundle scripts in dev mode,
    // clear browser cache/storage and unregister any old service worker cleanly.
    const sendSwCleanupClientScript = (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Clear-Site-Data', '"cache", "storage"');
      res.send(`
        (async () => {
          try {
            if ('serviceWorker' in navigator) {
              const regs = await navigator.serviceWorker.getRegistrations();
              await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
            }
            if ('caches' in window) {
              const keys = await caches.keys();
              await Promise.all(keys.map((k) => caches.delete(k).catch(() => {})));
            }
            let alreadyReloaded = false;
            try {
              alreadyReloaded = sessionStorage.getItem('sw_cleanup_reloaded') === '1';
              sessionStorage.setItem('sw_cleanup_reloaded', '1');
            } catch (_) {}
            if (!alreadyReloaded) {
              window.location.reload();
            }
          } catch (_) {}
        })();
      `);
    };

    app.get('/registerSW.js', sendSwCleanupClientScript);
    app.get(/^\/workbox-.*\.js$/, sendSwCleanupClientScript);
    app.get(/^\/assets\/.*\.js$/, sendSwCleanupClientScript);

    app.get('/manifest.webmanifest', (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        id: '/',
        name: 'UK Monarchs Timeline',
        short_name: 'UK Monarchs',
        start_url: '/',
        display: 'standalone',
        background_color: '#0f172a',
        theme_color: '#0f172a',
      });
    });

    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: { server: httpServer },
        },
        appType: 'spa',
      });

      app.get(
        ['/', '/index.html', '/en', '/en/', '/fr', '/fr/', '/es', '/es/', '/zh', '/zh/', '/hi', '/hi/', '/ar', '/ar/', '/ja', '/ja/'],
        async (req: Request, res: Response, next: NextFunction) => {
          if (!isHtmlPageRoute(req.path)) {
            next();
            return;
          }
          try {
            const rawTemplate = fs.readFileSync(sourceIndexPath, 'utf8');
            const lang = resolveRequestedSeoLang(req);
            const localizedTemplate = injectSeoIntoHtml(
              rawTemplate,
              lang,
              resolveBaseUrl(req)
            );
            const transformed = await vite.transformIndexHtml(
              req.originalUrl,
              localizedTemplate
            );
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
            res.send(transformed);
          } catch (err) {
            next(err);
          }
        }
      );

      app.use(vite.middlewares);
    } catch (err) {
      if (fs.existsSync(distIndexPath)) {
        serveStaticDist();
      } else {
        throw err;
      }
    }
  } else {
    serveStaticDist();
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Server listening on http://0.0.0.0:${PORT} (${shouldUseViteDev ? 'dev' : 'production'})`
    );
  });
}

startServer();
