import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

// Load local env files without overriding environment variables already injected by the host
for (const envFile of ['.env.local', '.env']) {
  const fullPath = path.join(projectRoot, envFile);
  if (fs.existsSync(fullPath)) {
    dotenv.config({ path: fullPath, override: false });
  }
}

export const GEMINI_MODEL = 'gemini-4-hydrogen';

export interface GroundingSource {
  uri: string;
  title: string;
}

export function resolveGeminiApiKey(): string | undefined {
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

export function isGeminiConfigured(): boolean {
  return Boolean(resolveGeminiApiKey());
}

export function getGeminiClient(): GoogleGenAI {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    const err = new Error(
      'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in your environment variables or Settings > Secrets.'
    ) as Error & { status?: number };
    err.status = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: unknown) {
      lastError = error;
      const status =
        typeof error === 'object' &&
        error !== null &&
        'status' in error &&
        typeof (error as { status: unknown }).status === 'number'
          ? (error as { status: number }).status
          : 0;
      const isRetryable = status === 429 || (status >= 500 && status < 600);
      if (!isRetryable || attempt === maxAttempts) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

export async function generateMonarchHistory(
  monarchName: string,
  targetLanguage = 'English'
): Promise<{ text: string; sources: GroundingSource[] }> {
  const ai = getGeminiClient();
  const prompt = `Search the internet for information about the British monarch ${monarchName}.
Write a brief history about them in an engaging and accessible tone. Focus on their rise to power, key events during their reign, and their legacy. Keep it concise, around 3-4 paragraphs.

CRITICAL INSTRUCTION: You must translate the information you find on the internet on the fly and write your ENTIRE final response in ${targetLanguage}.`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    })
  );

  const groundingChunks =
    response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const rawSources: GroundingSource[] = [];
  for (const chunk of groundingChunks) {
    const web = chunk?.web;
    if (web?.uri && web?.title) {
      rawSources.push({ uri: web.uri, title: web.title });
    }
  }
  const uniqueSources = Array.from(
    new Map(rawSources.map((item) => [item.uri, item])).values()
  );

  return {
    text: response.text ?? '',
    sources: uniqueSources,
  };
}

export async function translateMonarchText(
  text: string,
  targetLanguage = 'English'
): Promise<{ text: string }> {
  const ai = getGeminiClient();
  const prompt = `Translate the following text into ${targetLanguage}. Maintain the original formatting and tone.\n\n${text}`;

  const response = await withRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
    })
  );

  return {
    text: response.text ?? '',
  };
}

export function extractErrorInfo(error: unknown, fallbackMessage: string): {
  status: number;
  message: string;
} {
  const rawStatus =
    typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status: unknown }).status === 'number'
      ? (error as { status: number }).status
      : 500;
  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const message = error instanceof Error ? error.message : fallbackMessage;
  return { status, message };
}
