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

export const GEMINI_MODELS = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
] as const;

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
      'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in Settings > Secrets or your host environment variables.'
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

function isModelNotFoundError(error: unknown): boolean {
  const status = getErrorStatus(error);
  const msg = error instanceof Error ? error.message.toLowerCase() : '';
  return (
    status === 404 ||
    msg.includes('not found') ||
    msg.includes('is not supported for generatecontent')
  );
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

async function generateWithFallback(
  ai: GoogleGenAI,
  contents: string,
  useSearch: boolean
) {
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        ...(useSearch ? { config: { tools: [{ googleSearch: {} }] } } : {}),
      });
    } catch (error: unknown) {
      lastError = error;

      // Never hide auth/key errors behind fallbacks
      if (isAuthError(error)) {
        throw error;
      }

      // If search grounding itself is unsupported on this model/key, retry same model without search
      if (useSearch && !isModelNotFoundError(error)) {
        try {
          return await ai.models.generateContent({
            model,
            contents,
          });
        } catch (retryError: unknown) {
          lastError = retryError;
          if (isAuthError(retryError)) {
            throw retryError;
          }
        }
      }

      // If model isn't available on this remote key/endpoint, try next model in list
      if (isModelNotFoundError(lastError)) {
        continue;
      }

      // Retry once on transient 429/5xx
      const status = getErrorStatus(lastError);
      if (status === 429 || (status >= 500 && status < 600)) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        try {
          return await ai.models.generateContent({
            model,
            contents,
            ...(useSearch ? { config: { tools: [{ googleSearch: {} }] } } : {}),
          });
        } catch (retryError: unknown) {
          lastError = retryError;
        }
      }

      throw lastError;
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

  const response = await generateWithFallback(ai, prompt, true);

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

  const response = await generateWithFallback(ai, prompt, false);

  return {
    text: response.text ?? '',
  };
}

export function extractErrorInfo(
  error: unknown,
  fallbackMessage: string
): {
  status: number;
  message: string;
} {
  const rawStatus = getErrorStatus(error);
  const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
  const message = error instanceof Error ? error.message : fallbackMessage;
  return { status, message };
}
