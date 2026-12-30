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
  'gemini-3.5-flash-lite',
  'gemini-helium',
] as const;

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface MonarchHistoryResult {
  text: string;
  sources: GroundingSource[];
  cached?: boolean;
}

interface CacheEntry {
  text: string;
  sources: GroundingSource[];
  expiresAt: number;
}

const HISTORY_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_HISTORY_CACHE_SIZE = 300;
const historyCache = new Map<string, CacheEntry>();
const inFlightHistory = new Map<string, Promise<MonarchHistoryResult>>();

let sharedClient: GoogleGenAI | null = null;
let sharedClientKey: string | undefined;

function getCacheKey(monarchName: string, targetLanguage: string): string {
  return `${monarchName.trim().toLowerCase()}::${targetLanguage.trim().toLowerCase()}`;
}

function getCachedHistory(key: string): MonarchHistoryResult | null {
  const entry = historyCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    historyCache.delete(key);
    return null;
  }
  // Refresh insertion order for simple LRU behavior
  historyCache.delete(key);
  historyCache.set(key, entry);
  return { text: entry.text, sources: entry.sources, cached: true };
}

function setCachedHistory(key: string, text: string, sources: GroundingSource[]): void {
  const trimmed = text.trim();
  if (!trimmed) return;
  if (historyCache.size >= MAX_HISTORY_CACHE_SIZE) {
    const oldestKey = historyCache.keys().next().value;
    if (oldestKey !== undefined) {
      historyCache.delete(oldestKey);
    }
  }
  historyCache.set(key, {
    text: trimmed,
    sources,
    expiresAt: Date.now() + HISTORY_CACHE_TTL_MS,
  });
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

  if (!sharedClient || sharedClientKey !== apiKey) {
    sharedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    sharedClientKey = apiKey;
  }

  return sharedClient;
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
    msg.includes('is not supported')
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

function buildHistoryPrompt(monarchName: string, targetLanguage: string): string {
  return `Use Google Search to verify facts and cite sources. Write a concise, engaging history of British monarch ${monarchName} in 2-3 short paragraphs (about 130-160 words) covering their rise to power, key events during their reign, and their legacy. Write the entire response in ${targetLanguage}.`;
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

export interface StreamHistoryCallbacks {
  onChunk: (text: string) => void;
  onSources: (sources: GroundingSource[]) => void;
  onDone: (info: { cached: boolean }) => void;
  signal?: AbortSignal;
}

export async function streamMonarchHistory(
  monarchName: string,
  targetLanguage = 'English',
  callbacks: StreamHistoryCallbacks
): Promise<void> {
  const key = getCacheKey(monarchName, targetLanguage);
  const cached = getCachedHistory(key);
  if (cached) {
    callbacks.onChunk(cached.text);
    if (cached.sources.length > 0) {
      callbacks.onSources(cached.sources);
    }
    callbacks.onDone({ cached: true });
    return;
  }

  const ai = getGeminiClient();
  const prompt = buildHistoryPrompt(monarchName, targetLanguage);
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    const attempts = [true, false]; // Prefer Google Search grounding, fall back to ungrounded if search fails
    for (const useSearch of attempts) {
      if (callbacks.signal?.aborted) return;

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
          if (callbacks.signal?.aborted) return;
          const event = rawEvent as {
            event_type?: string;
            delta?: {
              type?: string;
              text?: string;
              annotations?: unknown;
            };
            interaction?: {
              steps?: unknown;
            };
          };

          if (event.event_type === 'step.delta' && event.delta) {
            if (event.delta.type === 'text' && event.delta.text) {
              fullText += event.delta.text;
              callbacks.onChunk(event.delta.text);
            }
            if (extractUrlCitationsFromAnnotations(event.delta.annotations, sourcesMap)) {
              callbacks.onSources(Array.from(sourcesMap.values()));
            }
          } else if (event.event_type === 'interaction.completed') {
            if (extractSourcesFromSteps(event.interaction?.steps, sourcesMap)) {
              callbacks.onSources(Array.from(sourcesMap.values()));
            }
          }
        }

        const finalSources = Array.from(sourcesMap.values());
        setCachedHistory(key, fullText, finalSources);
        callbacks.onDone({ cached: false });
        return;
      } catch (error: unknown) {
        lastError = error;
        if (callbacks.signal?.aborted) return;
        if (isAuthError(error)) {
          throw error;
        }
        // If we already streamed partial text to the client, don't splice a second response
        if (fullText.length > 0) {
          throw error;
        }
        // If the model itself isn't found, skip straight to the next model
        if (isModelNotFoundError(error)) {
          break;
        }
        // If search grounding failed on this model, try ungrounded before falling back
        if (useSearch) {
          continue;
        }
      }
    }
  }

  throw lastError ?? new Error('Failed to fetch monarch history.');
}

async function generateInteractionWithFallback(
  ai: GoogleGenAI,
  input: string,
  useSearch: boolean
) {
  let lastError: unknown;

  for (const model of GEMINI_MODELS) {
    try {
      return await ai.interactions.create({
        model,
        input,
        ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
        generation_config: { thinking_level: 'minimal' },
        store: false,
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
          return await ai.interactions.create({
            model,
            input,
            generation_config: { thinking_level: 'minimal' },
            store: false,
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
        await new Promise((resolve) => setTimeout(resolve, 400));
        try {
          return await ai.interactions.create({
            model,
            input,
            ...(useSearch ? { tools: [{ type: 'google_search' }] } : {}),
            generation_config: { thinking_level: 'minimal' },
            store: false,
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
): Promise<MonarchHistoryResult> {
  const key = getCacheKey(monarchName, targetLanguage);
  const cached = getCachedHistory(key);
  if (cached) {
    return cached;
  }

  const pending = inFlightHistory.get(key);
  if (pending) {
    return pending;
  }

  const task = (async (): Promise<MonarchHistoryResult> => {
    const ai = getGeminiClient();
    const prompt = buildHistoryPrompt(monarchName, targetLanguage);
    const interaction = await generateInteractionWithFallback(ai, prompt, true);

    const sourcesMap = new Map<string, GroundingSource>();
    extractSourcesFromSteps(interaction.steps, sourcesMap);
    const uniqueSources = Array.from(sourcesMap.values());
    const text = interaction.output_text ?? '';

    setCachedHistory(key, text, uniqueSources);
    return {
      text,
      sources: uniqueSources,
      cached: false,
    };
  })();

  inFlightHistory.set(key, task);
  try {
    return await task;
  } finally {
    inFlightHistory.delete(key);
  }
}

interface TranslationCacheEntry {
  value: string;
  expiresAt: number;
}

const TRANSLATION_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_TRANSLATION_CACHE_SIZE = 5000;
const translationCache = new Map<string, TranslationCacheEntry>();

function getTranslationCacheKey(text: string, targetLanguage: string): string {
  return `${targetLanguage.trim().toLowerCase()}::${text}`;
}

function getCachedTranslation(text: string, targetLanguage: string): string | null {
  const key = getTranslationCacheKey(text, targetLanguage);
  const entry = translationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    translationCache.delete(key);
    return null;
  }
  translationCache.delete(key);
  translationCache.set(key, entry);
  return entry.value;
}

function setCachedTranslation(text: string, targetLanguage: string, value: string): void {
  const trimmed = value.trim();
  if (!trimmed) return;
  const key = getTranslationCacheKey(text, targetLanguage);
  if (translationCache.size >= MAX_TRANSLATION_CACHE_SIZE) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey !== undefined) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, {
    value: trimmed,
    expiresAt: Date.now() + TRANSLATION_CACHE_TTL_MS,
  });
}

export async function translateMonarchText(
  text: string,
  targetLanguage = 'English'
): Promise<{ text: string }> {
  const cached = getCachedTranslation(text, targetLanguage);
  if (cached) {
    return { text: cached };
  }

  const ai = getGeminiClient();
  const prompt = `Translate the following text into ${targetLanguage}. Maintain the original formatting and tone.\n\n${text}`;

  const interaction = await generateInteractionWithFallback(ai, prompt, false);
  const translated = interaction.output_text?.trim() ?? '';
  if (translated) {
    setCachedTranslation(text, targetLanguage, translated);
  }

  return {
    text: translated || text,
  };
}

export async function translateMonarchTextsBatch(
  texts: string[],
  targetLanguage = 'English'
): Promise<{ translations: Record<string, string>; cachedCount: number }> {
  const uniqueTexts = Array.from(
    new Set(texts.map((item) => item.trim()).filter(Boolean))
  ).slice(0, 120);

  const translations: Record<string, string> = {};
  if (uniqueTexts.length === 0 || targetLanguage.trim().toLowerCase() === 'english') {
    for (const item of uniqueTexts) {
      translations[item] = item;
    }
    return { translations, cachedCount: uniqueTexts.length };
  }

  const uncached: string[] = [];
  let cachedCount = 0;

  for (const item of uniqueTexts) {
    const hit = getCachedTranslation(item, targetLanguage);
    if (hit) {
      translations[item] = hit;
      cachedCount++;
    } else {
      uncached.push(item);
    }
  }

  if (uncached.length === 0) {
    return { translations, cachedCount };
  }

  const ai = getGeminiClient();
  const prompt = `Translate each historical name, title, date notation (e.g. "m. 856", "c. 800", "d. 888", "Present"), or historical note in the JSON array below into natural, historically accurate ${targetLanguage}.
Return a JSON object with a single key "translations" containing an array of strings with the EXACT SAME LENGTH (${uncached.length}) and in the EXACT SAME ORDER as the input array. Do not merge, skip, or reorder items. Keep numeric years intact.

Input JSON array:
${JSON.stringify(uncached)}`;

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

      const rawJson = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(rawJson) as { translations?: unknown };
      if (Array.isArray(parsed.translations) && parsed.translations.length === uncached.length) {
        for (let i = 0; i < uncached.length; i++) {
          const src = uncached[i];
          const translated =
            typeof parsed.translations[i] === 'string' && parsed.translations[i].trim()
              ? parsed.translations[i].trim()
              : src;
          translations[src] = translated;
          setCachedTranslation(src, targetLanguage, translated);
        }
        return { translations, cachedCount };
      }

      // If array length drifted slightly, populate what we can safely
      if (Array.isArray(parsed.translations)) {
        for (let i = 0; i < uncached.length; i++) {
          const src = uncached[i];
          const candidate = parsed.translations[i];
          const translated =
            typeof candidate === 'string' && candidate.trim() ? candidate.trim() : src;
          translations[src] = translated;
        }
        return { translations, cachedCount };
      }
    } catch (error: unknown) {
      lastError = error;
      if (isAuthError(error)) {
        throw error;
      }
      if (isModelNotFoundError(error)) {
        continue;
      }
      throw error;
    }
  }

  throw lastError ?? new Error('Failed to translate batch content.');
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
