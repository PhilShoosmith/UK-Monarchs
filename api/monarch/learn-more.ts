import type { IncomingMessage, ServerResponse } from 'http';
import { GoogleGenAI } from '@google/genai';

const GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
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
    const monarchName =
      typeof body?.monarchName === 'string' ? body.monarchName.trim() : '';
    const targetLanguage =
      typeof body?.targetLanguage === 'string' && body.targetLanguage.trim()
        ? body.targetLanguage.trim()
        : 'English';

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

    const prompt = `Search the internet for information about the British monarch ${monarchName}.
Write a brief history about them in an engaging and accessible tone. Focus on their rise to power, key events during their reign, and their legacy. Keep it concise, around 3-4 paragraphs.

CRITICAL INSTRUCTION: You must translate the information you find on the internet on the fly and write your ENTIRE final response in ${targetLanguage}.`;

    let response;
    let lastError: unknown;
    for (const model of GEMINI_MODELS) {
      try {
        response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { tools: [{ googleSearch: {} }] },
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
          try {
            response = await ai.models.generateContent({ model, contents: prompt });
            break;
          } catch (retryErr: unknown) {
            lastError = retryErr;
          }
        }
      }
    }

    if (!response) {
      throw lastError ?? new Error('Failed to generate monarch history.');
    }

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const rawSources: Array<{ uri: string; title: string }> = [];
    for (const chunk of groundingChunks) {
      const web = chunk?.web;
      if (web?.uri && web?.title) {
        rawSources.push({ uri: web.uri, title: web.title });
      }
    }
    const uniqueSources = Array.from(
      new Map(rawSources.map((item) => [item.uri, item])).values()
    );

    sendJson(res, 200, {
      text: response.text ?? '',
      sources: uniqueSources,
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
