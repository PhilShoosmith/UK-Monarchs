import { useEffect, useState, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

const STORAGE_PREFIX = 'uk_monarchs_dyn_tr_v1_';
const CACHE_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days
const MAX_ENTRIES_PER_LANG = 1500;

interface StoredDict {
  updatedAt: number;
  entries: Record<string, string>;
}

const memoryCache = new Map<string, Record<string, string>>();

function getLangCode(rawLang: string | undefined): string {
  const lower = (rawLang || 'en').toLowerCase();
  if (lower.startsWith('zh')) return 'zh';
  if (lower.startsWith('ar')) return 'ar';
  if (lower.startsWith('es')) return 'es';
  if (lower.startsWith('hi')) return 'hi';
  if (lower.startsWith('ja')) return 'ja';
  if (lower.startsWith('fr')) return 'fr';
  return 'en';
}

function getTargetLanguageName(langCode: string): string {
  switch (langCode) {
    case 'zh':
      return 'Chinese';
    case 'ar':
      return 'Arabic';
    case 'es':
      return 'Spanish';
    case 'hi':
      return 'Hindi';
    case 'ja':
      return 'Japanese';
    case 'fr':
      return 'French';
    default:
      return 'English';
  }
}

function loadDict(langCode: string): Record<string, string> {
  const existing = memoryCache.get(langCode);
  if (existing) return existing;

  const fresh: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${langCode}`);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredDict;
      if (
        parsed &&
        typeof parsed.updatedAt === 'number' &&
        Date.now() - parsed.updatedAt < CACHE_TTL_MS &&
        parsed.entries &&
        typeof parsed.entries === 'object'
      ) {
        Object.assign(fresh, parsed.entries);
      }
    }
  } catch {
    // Ignore storage read errors
  }

  memoryCache.set(langCode, fresh);
  return fresh;
}

function saveDict(langCode: string, dict: Record<string, string>): void {
  try {
    const keys = Object.keys(dict);
    const trimmedEntries =
      keys.length > MAX_ENTRIES_PER_LANG
        ? Object.fromEntries(keys.slice(-MAX_ENTRIES_PER_LANG).map((k) => [k, dict[k]]))
        : dict;
    const payload: StoredDict = {
      updatedAt: Date.now(),
      entries: trimmedEntries,
    };
    localStorage.setItem(`${STORAGE_PREFIX}${langCode}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

function isPureNumericOrPunctuation(text: string): boolean {
  return /^[\d\s–—\-/,.;:()]+$/.test(text);
}

export function useDynamicTranslations(texts: Array<string | undefined | null>) {
  const { t, i18n } = useTranslation();
  const langCode = getLangCode(i18n.language);
  const [dictVersion, setDictVersion] = useState(0);
  const [isTranslating, setIsTranslating] = useState(false);

  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

  // Deduplicate and build a stable signature for the current set of texts
  const candidateTexts = useMemo(() => {
    const set = new Set<string>();
    for (const raw of texts) {
      const trimmed = raw?.trim();
      if (!trimmed) continue;
      if (isPureNumericOrPunctuation(trimmed)) continue;
      set.add(trimmed);
    }
    return Array.from(set);
  }, [texts]);

  const textsKey = useMemo(() => candidateTexts.join('\u0001'), [candidateTexts]);

  useEffect(() => {
    if (langCode === 'en' || candidateTexts.length === 0) {
      setIsTranslating(false);
      return;
    }

    const dict = loadDict(langCode);
    const missing = candidateTexts.filter(
      (text) => !dict[text] && !i18n.exists(text, { lng: langCode, fallbackLng: false })
    );

    if (missing.length === 0) {
      setIsTranslating(false);
      return;
    }

    const controller = new AbortController();
    setIsTranslating(true);

    const run = async () => {
      try {
        const targetLanguage = getTargetLanguageName(langCode);
        // Chunk into batches of 90 just in case a monarch has many contemporary leaders (e.g. Elizabeth II)
        const chunkSize = 90;
        for (let i = 0; i < missing.length; i += chunkSize) {
          if (controller.signal.aborted) return;
          const chunk = missing.slice(i, i + chunkSize);
          const response = await fetch(`${apiBaseUrl}/api/monarch/translate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              texts: chunk,
              targetLanguage,
            }),
            signal: controller.signal,
          });

          if (!response.ok) continue;
          const data = (await response.json()) as {
            translations?: Record<string, string>;
          };

          if (data?.translations && typeof data.translations === 'object') {
            let updated = false;
            for (const [src, translated] of Object.entries(data.translations)) {
              if (typeof translated === 'string' && translated.trim()) {
                dict[src] = translated.trim();
                updated = true;
              }
            }
            if (updated) {
              saveDict(langCode, dict);
              if (!controller.signal.aborted) {
                setDictVersion((v) => v + 1);
              }
            }
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Dynamic family tree translation failed:', err);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsTranslating(false);
        }
      }
    };

    run();
    return () => {
      controller.abort();
    };
  }, [langCode, textsKey, apiBaseUrl, i18n]);

  const tr = useCallback(
    (text?: string): string => {
      if (!text) return '';
      const trimmed = text.trim();
      if (!trimmed) return text;
      if (langCode === 'en') return text;

      if (i18n.exists(trimmed, { lng: langCode, fallbackLng: false })) {
        return t(trimmed);
      }

      const dict = loadDict(langCode);
      if (dict[trimmed]) {
        return dict[trimmed];
      }

      // Handle common "YYYY–Present" pattern even before batch arrives
      if (trimmed.includes('Present')) {
        return trimmed.replace(/Present/g, t('Present'));
      }

      return text;
    },
    // dictVersion ensures consumers re-render as soon as fresh batch translations arrive
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [langCode, i18n, t, dictVersion]
  );

  return { tr, isTranslating };
}
