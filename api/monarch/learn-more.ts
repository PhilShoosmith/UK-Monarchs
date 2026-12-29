import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-helium',
] as const;

interface GroundingSource {
  uri: string;
  title: string;
}

interface ServerlessRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
}

function resolveApiKey(): string | undefined {
  const candidates = [
    process.env.GEMINI_API_KEY,
    process.env.VITE_GEMINI_API_KEY,
    process.env.GOOGLE_API_KEY,
    process.env.API_KEY,
  ];
  for (const raw of candidates) {
    const trimmed = raw?.trim();
    if (trimmed && trimmed !== 'your_gemini_api_key_here') {
      return trimmed;
    }
  }
  return undefined;
}

function setCorsHeaders(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  setCorsHeaders(res);
  res.setHeader('Content-Type', 'application/json');
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

async function parseBody(req: ServerlessRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}');
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

function getErrorStatus(error: unknown): number {
  if (
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
  ) {
    return (error as { status: number }).status;
  }
  return 0;
}

function isAuthError(error: unknown): boolean {
  const status = getErrorStatus(error);
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    status === 401 ||
    status === 403 ||
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('permission_denied')
  );
}

function isModelNotFoundError(error: unknown): boolean {
  const status = getErrorStatus(error);
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return status === 404 || msg.includes('not found') || msg.includes('is not supported');
}

function extractUrlCitationsFromAnnotations(
  annotations: unknown,
  targetMap: Map<string, GroundingSource>
): boolean {
  if (!Array.isArray(annotations)) return false;
  let added = false;
  for (const raw of annotations) {
    if (!raw || typeof raw !== 'object') continue;
    const ann = raw as { type?: unknown; url?: unknown; title?: unknown };
    if (ann.type === 'url_citation' && typeof ann.url === 'string' && ann.url.trim()) {
      const uri = ann.url.trim();
      if (!targetMap.has(uri)) {
        let title = typeof ann.title === 'string' ? ann.title.trim() : '';
        if (!title) {
          try {
            title = new URL(uri).hostname;
          } catch {
            title = uri;
          }
        }
        targetMap.set(uri, { uri, title });
        added = true;
      }
    }
  }
  return added;
}

function extractSourcesFromSteps(
  steps: unknown,
  targetMap: Map<string, GroundingSource>
): boolean {
  if (!Array.isArray(steps)) return false;
  let added = false;
  for (const rawStep of steps) {
    if (!rawStep || typeof rawStep !== 'object') continue;
    const step = rawStep as { type?: unknown; content?: unknown };
    if (step.type === 'model_output' && Array.isArray(step.content)) {
      for (const rawBlock of step.content) {
        if (!rawBlock || typeof rawBlock !== 'object') continue;
        const block = rawBlock as { type?: unknown; annotations?: unknown };
        if (block.type === 'text') {
          if (extractUrlCitationsFromAnnotations(block.annotations, targetMap)) {
            added = true;
          }
        }
      }
    }
  }
  return added;
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerResponse
) {
  if (req.method === 'OPTIONS') {
    setCorsHeaders(res);
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  try {
    const body = await parseBody(req);
    const monarchName =
      typeof body?.monarchName === 'string' ? body.monarchName.trim() : '';
    const targetLanguage =
      typeof body?.targetLanguage === 'string' && body.targetLanguage.trim()
        ? body.targetLanguage.trim()
        : 'English';
    const wantsStream =
      body?.stream === true ||
      String(req.headers.accept || '').includes('text/event-stream');

    if (!monarchName) {
      sendJson(res, 400, { error: 'monarchName is required.' });
      return;
    }

    const apiKey = resolveApiKey();
    if (!apiKey) {
      sendJson(res, 500, {
        error:
          'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your deployment environment variables.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `Use Google Search to verify facts and cite sources. Write a concise, engaging history of British monarch ${monarchName} in 2-3 short paragraphs (about 130-160 words) covering their rise to power, key events during their reign, and their legacy. Write the entire response in ${targetLanguage}.`;

    if (wantsStream) {
      setCorsHeaders(res);
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.statusCode = 200;

      const writeEvent = (event: string, data: unknown) => {
        if (!res.writableEnded) {
          res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
        }
      };

      let lastError: unknown;
      for (const model of GEMINI_MODELS) {
        for (const useSearch of [true, false]) {
          let fullText = '';
          const sourcesMap = new Map<string, GroundingSource>();
          try {
            const stream = await ai.interactions.create({
              model,
              input: prompt,
              ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
              generation_config: { thinking_level: 'minimal' },
              stream: true,
              store: false,
            });
            for await (const rawEvent of stream) {
              const event = rawEvent as {
                event_type?: string;
                delta?: { type?: string; text?: string; annotations?: unknown };
                interaction?: { steps?: unknown };
              };
              if (event.event_type === 'step.delta' && event.delta) {
                if (event.delta.type === 'text' && event.delta.text) {
                  fullText += event.delta.text;
                  writeEvent('chunk', { text: event.delta.text });
                }
                if (extractUrlCitationsFromAnnotations(event.delta.annotations, sourcesMap)) {
                  writeEvent('sources', { sources: Array.from(sourcesMap.values()) });
                }
              } else if (event.event_type === 'interaction.completed') {
                if (extractSourcesFromSteps(event.interaction?.steps, sourcesMap)) {
                  writeEvent('sources', { sources: Array.from(sourcesMap.values()) });
                }
              }
            }
            writeEvent('done', { cached: false });
            res.end();
            return;
          } catch (err: unknown) {
            lastError = err;
            if (isAuthError(err) || fullText.length > 0) {
              const message = err instanceof Error ? err.message : 'Failed to fetch monarch history.';
              writeEvent('error', { error: message });
              res.end();
              return;
            }
            if (isModelNotFoundError(err)) break;
          }
        }
      }
      const message =
        lastError instanceof Error ? lastError.message : 'Failed to fetch monarch history.';
      writeEvent('error', { error: message });
      res.end();
      return;
    }

    let interaction;
    let lastError: unknown;
    for (const model of GEMINI_MODELS) {
      try {
        interaction = await ai.interactions.create({
          model,
          input: prompt,
          tools: [{ type: 'google_search' }],
          generation_config: { thinking_level: 'minimal' },
          store: false,
        });
        break;
      } catch (err: unknown) {
        lastError = err;
        if (isAuthError(err)) {
          throw err;
        }
        if (!isModelNotFoundError(err)) {
          try {
            interaction = await ai.interactions.create({
              model,
              input: prompt,
              generation_config: { thinking_level: 'minimal' },
              store: false,
            });
            break;
          } catch (retryErr: unknown) {
            lastError = retryErr;
            if (isAuthError(retryErr)) throw retryErr;
          }
        }
      }
    }

    if (!interaction) {
      throw lastError ?? new Error('Failed to generate monarch history.');
    }

    const sourcesMap = new Map<string, GroundingSource>();
    extractSourcesFromSteps(interaction.steps, sourcesMap);

    sendJson(res, 200, {
      text: interaction.output_text ?? '',
      sources: Array.from(sourcesMap.values()),
    });
  } catch (error: unknown) {
    console.error('Error in serverless /api/monarch/learn-more:', error);
    const rawStatus = getErrorStatus(error);
    const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    const message =
      error instanceof Error ? error.message : 'Failed to fetch monarch history.';
    sendJson(res, status, { error: message });
  }
}
