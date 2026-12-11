import type { IncomingMessage, ServerResponse } from 'http';
import {
  generateMonarchHistory,
  extractErrorInfo,
} from '../../lib/geminiServer.ts';

interface ServerlessRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
}

interface ServerlessResponse extends ServerResponse {
  status?: (code: number) => ServerlessResponse;
  json?: (body: unknown) => void;
}

function sendJson(res: ServerlessResponse, statusCode: number, payload: unknown) {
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

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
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

    const result = await generateMonarchHistory(monarchName, targetLanguage);
    sendJson(res, 200, result);
  } catch (error: unknown) {
    console.error('Error in serverless /api/monarch/learn-more:', error);
    const { status, message } = extractErrorInfo(
      error,
      'Failed to fetch monarch history.'
    );
    sendJson(res, status, { error: message });
  }
}
