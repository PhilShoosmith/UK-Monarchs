import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

const GEMINI_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-helium',
] as const;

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

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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

export default async function handler(
  req: ServerlessRequest,
  res: ServerResponse
) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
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
    const targetLanguage =
      typeof body?.targetLanguage === 'string' && body.targetLanguage.trim()
        ? body.targetLanguage.trim()
        : 'English';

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

    if (Array.isArray(body?.texts)) {
      const uniqueTexts = Array.from(
        new Set(
          body.texts
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter(Boolean)
        )
      ).slice(0, 120);

      if (uniqueTexts.length === 0 || targetLanguage.toLowerCase() === 'english') {
        const identity: Record<string, string> = {};
        for (const item of uniqueTexts) identity[item] = item;
        sendJson(res, 200, { translations: identity, cachedCount: uniqueTexts.length });
        return;
      }

      const prompt = `Translate each historical name, title, date notation (e.g. "m. 856", "c. 800", "d. 888", "Present"), or historical note in the JSON array below into natural, historically accurate ${targetLanguage}.
Return a JSON object with a single key "translations" containing an array of strings with the EXACT SAME LENGTH (${uniqueTexts.length}) and in the EXACT SAME ORDER as the input array. Do not merge, skip, or reorder items. Keep numeric years intact.

Input JSON array:
${JSON.stringify(uniqueTexts)}`;

      let lastError: unknown;
      for (const model of GEMINI_MODELS) {
        try {
          const interaction = await ai.interactions.create({
            model,
            input: prompt,
            generation_config: { thinking_level: 'minimal' },
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  translations: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['translations'],
              },
            },
            store: false,
          });
          const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
            translations?: unknown;
          };
          if (Array.isArray(parsed.translations)) {
            const translations: Record<string, string> = {};
            for (let i = 0; i < uniqueTexts.length; i++) {
              const src = uniqueTexts[i];
              const candidate = parsed.translations[i];
              translations[src] =
                typeof candidate === 'string' && candidate.trim() ? candidate.trim() : src;
            }
            sendJson(res, 200, { translations, cachedCount: 0 });
            return;
          }
        } catch (err: unknown) {
          lastError = err;
          const status = getErrorStatus(err);
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          if (status === 401 || status === 403 || msg.includes('api_key_invalid')) {
            throw err;
          }
          if (status !== 404 && !msg.includes('not found')) {
            throw err;
          }
        }
      }
      throw lastError ?? new Error('Failed to translate batch content.');
    }

    const text = typeof body?.text === 'string' ? body.text.trim() : '';
    if (!text) {
      sendJson(res, 400, { error: 'text or texts is required.' });
      return;
    }

    const prompt = `Translate the following text into ${targetLanguage}. Maintain the original formatting and tone.\n\n${text}`;
    let interaction;
    let lastError: unknown;
    for (const model of GEMINI_MODELS) {
      try {
        interaction = await ai.interactions.create({
          model,
          input: prompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        });
        break;
      } catch (err: unknown) {
        lastError = err;
        const status = getErrorStatus(err);
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (status === 401 || status === 403 || msg.includes('api_key_invalid')) {
          throw err;
        }
        if (status !== 404 && !msg.includes('not found')) {
          throw err;
        }
      }
    }

    if (!interaction) {
      throw lastError ?? new Error('Failed to translate content.');
    }

    sendJson(res, 200, { text: interaction.output_text ?? '' });
  } catch (error: unknown) {
    console.error('Error in serverless /api/monarch/translate:', error);
    const rawStatus = getErrorStatus(error);
    const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    const message =
      error instanceof Error ? error.message : 'Failed to translate content.';
    sendJson(res, status, { error: message });
  }
}
