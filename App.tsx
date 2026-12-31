import React, { useState, useCallback, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { Monarch, GameState, AnyLastGuess, GameMode, EraFilter, RoundLength, GameOptions, RoundResult, PlayerProgress } from './types';
import { getGameMonarchs, allMonarchs, getSuccessorGameMonarchs, getDailyChallengeMonarchs, filterMonarchsByEra } from './services/gameService';
import { loadProgress, recordCompletedGame, resetProgress, getTodayDateKey } from './services/progressService';
import { ROUNDS_PER_GAME, YEAR_TOLERANCE, ROUND_DURATION_SECONDS, HISTORICAL_PERIODS, getEraGameplayConfig } from './constants';
import StartScreen from './components/StartScreen';
import Scoreboard from './components/Scoreboard';
import MonarchCard from './components/MonarchCard';
import Timeline from './components/Timeline';
import Feedback from './components/Feedback';
import Confetti from './components/Confetti';
import NextMonarchGuesser from './components/NextMonarchGuesser';
import MonarchGuesser from './components/MonarchGuesser';
import OfflineIndicator from './components/OfflineIndicator';
import { audioService } from './services/audioService';
import HistoricalTimelinesApps from './components/HistoricalTimelinesApps';
import {
  LANG_STORAGE_KEY,
  SEO_BY_LANG,
  SUPPORTED_SEO_LANGS,
  buildStructuredData,
  getSeoForLanguage,
  getSeoPathForLang,
  normalizeSeoLang,
} from './lib/seoConfig';

const EndScreen = lazy(() => import('./components/EndScreen'));
const RAGModal = lazy(() => import('./components/RAGModal'));
const ReviewScreen = lazy(() => import('./components/ReviewScreen'));
const PrivacyPolicy = lazy(() => import('./components/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./components/TermsOfService'));
const HallOfFame = lazy(() => import('./components/HallOfFame'));
const FamilyTree = lazy(() => import('./components/FamilyTree'));
const ProgressModal = lazy(() => import('./components/ProgressModal'));

const ScreenLoader: React.FC = () => (
  <div className="w-full min-h-screen flex items-center justify-center bg-slate-900 text-slate-300">
    <div className="flex flex-col items-center gap-3">
      <div className="w-9 h-9 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
      <p className="text-sm tracking-wide text-slate-400">Loading…</p>
    </div>
  </div>
);

interface GroundingSource {
  uri: string;
  title: string;
}

interface CachedMonarchHistory {
  text: string;
  sources: GroundingSource[];
  expiresAt: number;
}

const LEARN_MORE_CACHE_KEY = 'uk_monarchs_learn_more_cache_v1';
const LEARN_MORE_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const LEARN_MORE_MAX_CACHE_ENTRIES = 60;

function readLearnMoreCache(): Map<string, CachedMonarchHistory> {
  const map = new Map<string, CachedMonarchHistory>();
  try {
    const raw = localStorage.getItem(LEARN_MORE_CACHE_KEY);
    if (!raw) return map;
    const parsed = JSON.parse(raw) as Record<string, CachedMonarchHistory>;
    const now = Date.now();
    for (const [key, entry] of Object.entries(parsed)) {
      if (
        entry &&
        typeof entry.text === 'string' &&
        Array.isArray(entry.sources) &&
        typeof entry.expiresAt === 'number' &&
        entry.expiresAt > now
      ) {
        map.set(key, entry);
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return map;
}

function writeLearnMoreCache(map: Map<string, CachedMonarchHistory>): void {
  try {
    const entries = Array.from(map.entries()).slice(-LEARN_MORE_MAX_CACHE_ENTRIES);
    localStorage.setItem(LEARN_MORE_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Ignore storage quota errors
  }
}

const periodToGradientMap: { [key: string]: string } = {
  'Anglo-Saxon & Danish': 'from-amber-800',
  'Norman & Plantagenet': 'from-red-800',
  'Tudor': 'from-green-800',
  'Stuart': 'from-sky-800',
  'Hanover & Windsor': 'from-purple-800',
};

const DynamicBackground: React.FC<{ period: (typeof HISTORICAL_PERIODS)[0] | null }> = ({ period }) => {
  return (
    <div className="fixed inset-0 -z-10 bg-slate-900">
      {HISTORICAL_PERIODS.map(p => (
        <div 
          key={p.name} 
          className={
            `absolute inset-0 bg-gradient-to-br ${periodToGradientMap[p.name]} to-slate-900 transition-opacity duration-1000 ease-in-out
             ${period?.name === p.name ? 'opacity-30' : 'opacity-0'}`
          } 
        />
      ))}
    </div>
  );
};


const parseMonarchsFromFile = (content: string): Monarch[] | null => {
  try {
    const regex = /export const allMonarchs: Monarch\[\] = (\[[\s\S]*?\]);/;
    const match = content.match(regex);
    if (!match || !match[1]) {
      console.error("Could not find monarch data in the file.");
      return null;
    }
    const arrayString = match[1];
    
    const parsedData: Monarch[] = new Function(`return ${arrayString}`)();

    if (!Array.isArray(parsedData) || (parsedData.length > 0 && (!('id' in parsedData[0]) || !('name' in parsedData[0])))) {
      console.error("Parsed data is not in the expected Monarch[] format.");
      return null;
    }
    return parsedData;
  } catch (error) {
    console.error("Error parsing monarch data file:", error);
    return null;
  }
};

import { useTranslation } from 'react-i18next';

const InstructionsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="instructions-modal-title"
    >
      <div
        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-2xl md:max-w-3xl w-full max-h-[90vh] flex flex-col animate-scale-in"
        onClick={e => e.stopPropagation()}
      >
        <header className="p-4 border-b border-slate-700 flex justify-between items-center flex-shrink-0">
          <h2 id="instructions-modal-title" className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            {t("How to Play UK Monarchs Timeline")}
          </h2>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors text-3xl leading-none font-bold"
            aria-label="Close"
          >
            &times;
          </button>
        </header>
        <div className="p-6 overflow-y-auto text-slate-300 space-y-4">
           <div>
            <h3 className="font-bold text-lg text-white mb-2">{t("The Goal")}</h3>
            <p>{t("Your goal is to test your knowledge of British monarchs. The game consists of {{rounds}} rounds.", { rounds: ROUNDS_PER_GAME })}</p>
          </div>
          <div>
            <h3 className="font-bold text-lg text-white mb-2">{t("Game Modes")}</h3>
             <ul className="list-disc list-inside space-y-3">
              <li>
                <strong className="bg-blue-600 text-white px-1.5 py-0.5 rounded">{t("Guess the Year")}:</strong> {t("Guess the Year description")}
              </li>
              <li>
                <strong className="bg-blue-600 text-white px-1.5 py-0.5 rounded">{t("Guess the Successor")}:</strong> {t("Guess the Successor description")}
              </li>
              <li>
                <strong className="bg-blue-600 text-white px-1.5 py-0.5 rounded">{t("Guess the Monarch")}:</strong> {t("Guess from Fact description")}
              </li>
            </ul>
             <p className="mt-4">{t("Timer description", { duration: ROUND_DURATION_SECONDS })}</p>
          </div>
          <div>
            <h3 className="font-bold text-lg text-white mb-2">{t("Scoring")}</h3>
            <p>
              {t("Scoring description", { tolerance: YEAR_TOLERANCE })}
            </p>
          </div>
           <div>
            <h3 className="font-bold text-lg text-white mb-2">{t("Learn More")}</h3>
            <p>{t("Learn More description")}</p>
          </div>
          <div className="pt-2">
            <h3 className="font-bold text-lg text-white mb-2">
              {t("Video Tutorial", "Video Tutorial")}
            </h3>
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-700 bg-slate-900 shadow-lg">
              <iframe
                className="absolute inset-0 w-full h-full"
                src="https://www.youtube-nocookie.com/embed/sVOdoDPeFR8"
                title={t("How to Play UK Monarchs Timeline Video Tutorial", "How to Play UK Monarchs Timeline Video Tutorial")}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />
            </div>
            <div className="mt-2 text-right">
              <a
                href="https://youtu.be/sVOdoDPeFR8"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-400 hover:text-blue-300 hover:underline inline-flex items-center gap-1"
              >
                {t("Watch on YouTube", "Watch on YouTube")} &rarr;
              </a>
            </div>
          </div>

          {/* Historical Timelines Apps section from Timelines Links.pdf */}
          <HistoricalTimelinesApps />
        </div>
         <footer className="p-4 flex justify-end border-t border-slate-700">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/50"
            >
              {t("Got it!")}
            </button>
        </footer>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const { t, i18n } = useTranslation();
  
  const [gameState, setGameState] = useState<GameState>('start');

  // Synchronize HTML lang/dir, document title, meta tags, canonical, hreflang, OpenGraph, Twitter & JSON-LD
  useEffect(() => {
    const langCode = normalizeSeoLang(i18n.language);
    const seo = getSeoForLanguage(langCode);
    const origin = window.location.origin;
    const langPath = getSeoPathForLang(langCode);
    const canonicalUrl = `${origin}${langPath}`;
    const ogImageUrl = `${origin}/og-image.png`;

    document.documentElement.dir = seo.dir;
    document.documentElement.lang = seo.htmlLang;

    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, langCode);
    } catch {
      // Ignore storage errors
    }

    // Update URL path cleanly for shareable localized URLs when on root or a language prefix
    const pathname = window.location.pathname;
    if (pathname === '/' || /^\/(en|fr|es|zh|hi|ar|ja)\/?$/i.test(pathname)) {
      if (pathname !== langPath) {
        const params = new URLSearchParams(window.location.search);
        params.delete('lang');
        const query = params.toString();
        const nextUrl = `${langPath}${query ? `?${query}` : ''}${window.location.hash}`;
        try {
          window.history.replaceState(window.history.state, '', nextUrl);
        } catch {
          // Ignore history restriction errors in sandboxed iframes
        }
      }
    }

    const activeTitle = seo.viewTitles[gameState] || seo.title;
    const activeDescription = seo.viewDescriptions[gameState] || seo.description;
    document.title = activeTitle;

    const upsertMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    upsertMeta('name', 'description', activeDescription);
    upsertMeta('name', 'keywords', seo.keywords);
    upsertMeta('name', 'application-name', seo.siteName);
    upsertMeta('name', 'apple-mobile-web-app-title', seo.appleTitle);

    upsertMeta('property', 'og:site_name', seo.siteName);
    upsertMeta('property', 'og:locale', seo.ogLocale);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:title', activeTitle);
    upsertMeta('property', 'og:description', activeDescription);
    upsertMeta('property', 'og:image', ogImageUrl);
    upsertMeta('property', 'og:image:alt', seo.ogImageAlt);

    // Replace og:locale:alternate tags cleanly for the other 6 languages
    document.head
      .querySelectorAll('meta[property="og:locale:alternate"]')
      .forEach((node) => node.remove());
    SUPPORTED_SEO_LANGS.filter((code) => code !== langCode).forEach((code) => {
      const altMeta = document.createElement('meta');
      altMeta.setAttribute('property', 'og:locale:alternate');
      altMeta.content = SEO_BY_LANG[code].ogLocale;
      document.head.appendChild(altMeta);
    });

    upsertMeta('name', 'twitter:title', activeTitle);
    upsertMeta('name', 'twitter:description', activeDescription);
    upsertMeta('name', 'twitter:image', ogImageUrl);
    upsertMeta('name', 'twitter:image:alt', seo.ogImageAlt);

    // Canonical URL
    let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.rel = 'canonical';
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonicalUrl;

    // hreflang alternate links for all 7 languages + x-default
    document.head
      .querySelectorAll('link[rel="alternate"][hreflang]')
      .forEach((node) => node.remove());
    SUPPORTED_SEO_LANGS.forEach((code) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = SEO_BY_LANG[code].hreflang;
      link.href = `${origin}${getSeoPathForLang(code)}`;
      document.head.appendChild(link);
    });
    const xDefaultLink = document.createElement('link');
    xDefaultLink.rel = 'alternate';
    xDefaultLink.hreflang = 'x-default';
    xDefaultLink.href = `${origin}/`;
    document.head.appendChild(xDefaultLink);

    // Update localized JSON-LD (@graph: WebSite + WebApplication + FAQPage + BreadcrumbList)
    let jsonLdScript = document.getElementById('structured-data-seo') as HTMLScriptElement | null;
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.id = 'structured-data-seo';
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }
    jsonLdScript.textContent = JSON.stringify(buildStructuredData(langCode, origin));
  }, [i18n.language, gameState]);
  const [gameMode, setGameMode] = useState<GameMode>('year');
  const [selectedEra, setSelectedEra] = useState<EraFilter>('all');
  const [selectedRoundLength, setSelectedRoundLength] = useState<RoundLength>(10);
  const [activeGameOptions, setActiveGameOptions] = useState<GameOptions>({ era: 'all', roundLength: 10 });
  const [allMonarchsData, setAllMonarchsData] = useState<Monarch[]>(allMonarchs);
  const [gameMonarchIds, setGameMonarchIds] = useState<number[]>([]);
  
  const [currentRound, setCurrentRound] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [totalTimeLeft, setTotalTimeLeft] = useState<number>(0);
  const [lastGuess, setLastGuess] = useState<AnyLastGuess | null>(null);
  const [roundResults, setRoundResults] = useState<RoundResult[]>([]);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [maxRunStreak, setMaxRunStreak] = useState<number>(0);
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [isNewPersonalBest, setIsNewPersonalBest] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<number>(ROUND_DURATION_SECONDS);
  const [typedYear, setTypedYear] = useState<string>('');
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminViewIndex, setAdminViewIndex] = useState<number>(0);
  const timerIdRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const timeLeftRef = useRef<number>(timeLeft);
  const currentStreakRef = useRef<number>(0);
  const maxRunStreakRef = useRef<number>(0);
  const roundResultsRef = useRef<RoundResult[]>([]);

  const [stagedPortraitChanges, setStagedPortraitChanges] = useState<Record<number, string>>({});
  const [stagedCoatOfArmsChanges, setStagedCoatOfArmsChanges] = useState<Record<number, string>>({});
  const [saveMessage, setSaveMessage] = useState<string>('');
  const [uploadMessage, setUploadMessage] = useState<string>('');
  
  // RAG Modal State
  const [isRagModalOpen, setIsRagModalOpen] = useState<boolean>(false);
  const [ragContent, setRagContent] = useState<{ title: string; text: string; imageUrl?: string; } | null>(null);
  const [ragSources, setRagSources] = useState<GroundingSource[]>([]);
  const [isRagLoading, setIsRagLoading] = useState<boolean>(false);
  const [isRagStreaming, setIsRagStreaming] = useState<boolean>(false);
  const ragCacheRef = useRef<Map<string, CachedMonarchHistory> | null>(null);
  const ragAbortRef = useRef<AbortController | null>(null);

  const [isInstructionsOpen, setIsInstructionsOpen] = useState<boolean>(false);
  const [isProgressOpen, setIsProgressOpen] = useState<boolean>(false);
  const [showConfetti, setShowConfetti] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => audioService.isMuted());

  const activeEraConfig = useMemo(
    () => getEraGameplayConfig(activeGameOptions.era),
    [activeGameOptions.era]
  );

  const handleToggleMute = useCallback(() => {
    const next = audioService.toggleMute();
    setIsMuted(next);
  }, []);

  useEffect(() => {
    timeLeftRef.current = timeLeft;
  }, [timeLeft]);

  const monarchs = useMemo(() =>
    gameMonarchIds
      .map(id => allMonarchsData.find(m => m.id === id))
      .filter((m): m is Monarch => m !== undefined),
    [gameMonarchIds, allMonarchsData]
  );

  const clearTimer = useCallback(() => {
    if (timerIdRef.current) {
      clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
  }, []);

  const startGame = useCallback((mode: GameMode, options?: GameOptions) => {
    audioService.init();
    audioService.stopTimerAudio();
    setShowConfetti(false);
    setGameMode(mode);

    const resolvedOptions: GameOptions = options ?? {
      era: selectedEra,
      roundLength: selectedRoundLength,
    };
    setActiveGameOptions(resolvedOptions);

    let gameMonarchs: Monarch[];
    if (resolvedOptions.practiceMonarchs && resolvedOptions.practiceMonarchs.length > 0) {
      gameMonarchs = [...resolvedOptions.practiceMonarchs].sort(() => 0.5 - Math.random());
    } else if (resolvedOptions.isDailyChallenge) {
      gameMonarchs = getDailyChallengeMonarchs(allMonarchsData, mode, getTodayDateKey());
    } else {
      gameMonarchs = mode === 'monarch'
        ? getSuccessorGameMonarchs(allMonarchsData, {
            era: resolvedOptions.era,
            roundLength: resolvedOptions.roundLength,
          })
        : getGameMonarchs(allMonarchsData, {
            era: resolvedOptions.era,
            roundLength: resolvedOptions.roundLength,
          });
    }

    const resolvedEraConfig = getEraGameplayConfig(resolvedOptions.era);

    setGameMonarchIds(gameMonarchs.map(m => m.id));
    setCurrentRound(0);
    setScore(0);
    setTotalTimeLeft(0);
    setLastGuess(null);
    roundResultsRef.current = [];
    setRoundResults([]);
    currentStreakRef.current = 0;
    maxRunStreakRef.current = 0;
    setCurrentStreak(0);
    setMaxRunStreak(0);
    setIsNewPersonalBest(false);
    setTimeLeft(resolvedEraConfig.roundDuration);
    timeLeftRef.current = resolvedEraConfig.roundDuration;
    setTypedYear('');
    setGameState('playing');
    window.scrollTo(0, 0);
  }, [allMonarchsData, selectedEra, selectedRoundLength]);

  const handlePracticeMissed = useCallback((missedMonarchs: Monarch[]) => {
    if (missedMonarchs.length === 0) return;
    startGame(gameMode, {
      era: activeGameOptions.era,
      roundLength: 10,
      practiceMonarchs: missedMonarchs,
    });
  }, [gameMode, activeGameOptions.era, startGame]);

  const finishGame = useCallback((finalScore: number, finalTotal: number, finalMaxStreak: number) => {
    clearTimer();
    audioService.stopTimerAudio();
    setShowConfetti(false);
    const { progress: updatedProgress, isNewPersonalBest: newBest } = recordCompletedGame({
      mode: gameMode,
      score: finalScore,
      totalRounds: finalTotal,
      maxStreak: finalMaxStreak,
      era: activeGameOptions.era,
      roundResults: roundResultsRef.current,
      isDailyChallenge: Boolean(activeGameOptions.isDailyChallenge),
      isPractice: Boolean(activeGameOptions.practiceMonarchs && activeGameOptions.practiceMonarchs.length > 0),
    });
    setProgress(updatedProgress);
    setIsNewPersonalBest(newBest);
    setGameState('end');
    window.scrollTo(0, 0);
  }, [clearTimer, gameMode, activeGameOptions]);

  const openInstructions = useCallback(() => setIsInstructionsOpen(true), []);
  const closeInstructions = useCallback(() => setIsInstructionsOpen(false), []);
  const openProgress = useCallback(() => setIsProgressOpen(true), []);
  const closeProgress = useCallback(() => setIsProgressOpen(false), []);
  const handleResetProgress = useCallback(() => {
    setProgress(resetProgress());
  }, []);

  const handleReview = useCallback(() => {
    setGameState('review');
  }, []);

  const handlePrivacy = useCallback(() => {
    setGameState('privacy');
  }, []);

  const handleTerms = useCallback(() => {
    setGameState('terms');
  }, []);

  const handleHallOfFame = useCallback(() => {
    setGameState('hall-of-fame');
  }, []);

  const [familyTreeMonarchId, setFamilyTreeMonarchId] = useState<number>(101);
  const [familyTreeReturnState, setFamilyTreeReturnState] = useState<GameState>('start');

  const handleFamilyTree = useCallback((monarchId?: number, returnState: GameState = 'start') => {
    if (typeof monarchId === 'number') {
      setFamilyTreeMonarchId(monarchId);
    }
    setFamilyTreeReturnState(returnState);
    setGameState('family-tree');
  }, []);

  const handleExitFamilyTree = useCallback(() => {
    setGameState(familyTreeReturnState);
  }, [familyTreeReturnState]);

  const handleExitReview = useCallback(() => {
    setGameState('start');
  }, []);

  const recordAnswerOutcome = useCallback((monarch: Monarch, guess: AnyLastGuess) => {
    if (guess.isCorrect) {
      currentStreakRef.current += 1;
      if (currentStreakRef.current > maxRunStreakRef.current) {
        maxRunStreakRef.current = currentStreakRef.current;
        setMaxRunStreak(maxRunStreakRef.current);
      }
      setCurrentStreak(currentStreakRef.current);
    } else {
      currentStreakRef.current = 0;
      setCurrentStreak(0);
    }
    roundResultsRef.current = [...roundResultsRef.current, { monarch, guess }];
    setRoundResults(roundResultsRef.current);
  }, []);

  const handleYearGuess = useCallback((guessedYear: number) => {
    if (gameState !== 'playing' || !monarchs[currentRound]) return;
    clearTimer();
    audioService.stopTimerAudio();
    const monarch = monarchs[currentRound];
    const correctYear = monarch.reignStart;
    const timedOut = guessedYear === 0;
    const isCorrect = !timedOut && Math.abs(guessedYear - correctYear) <= activeEraConfig.yearTolerance;

    if (isCorrect) {
      audioService.playCorrectSound();
      setScore(prevScore => prevScore + 1);
      setTotalTimeLeft(prev => prev + timeLeftRef.current);
      setShowConfetti(true);
    } else {
      audioService.playIncorrectSound();
    }

    const guess: AnyLastGuess = { type: 'year', isCorrect, guessedYear, correctYear, timedOut };
    recordAnswerOutcome(monarch, guess);
    setLastGuess(guess);
  }, [monarchs, currentRound, clearTimer, gameState, recordAnswerOutcome, activeEraConfig.yearTolerance]);

  const handleMonarchGuess = useCallback((guessedMonarchId: number) => {
    if (gameState !== 'playing' || !monarchs[currentRound]) return;
    clearTimer();
    audioService.stopTimerAudio();

    const monarch = monarchs[currentRound];
    const currentMonarchInFullList = allMonarchsData.findIndex(m => m.id === monarch.id);
    const correctSuccessor = allMonarchsData[currentMonarchInFullList + 1];
    
    if (!correctSuccessor) {
      console.error("Could not find a successor for the current monarch.");
      return;
    }
    
    const correctMonarchId = correctSuccessor.id;
    const timedOut = guessedMonarchId === 0;
    const isCorrect = !timedOut && guessedMonarchId === correctMonarchId;

    if (isCorrect) {
      audioService.playCorrectSound();
      setScore(prevScore => prevScore + 1);
      setTotalTimeLeft(prev => prev + timeLeftRef.current);
      setShowConfetti(true);
    } else {
      audioService.playIncorrectSound();
    }

    const guess: AnyLastGuess = { type: 'monarch', isCorrect, guessedMonarchId, correctMonarchId, timedOut };
    recordAnswerOutcome(monarch, guess);
    setLastGuess(guess);
  }, [monarchs, currentRound, clearTimer, allMonarchsData, gameState, recordAnswerOutcome]);
  
  const handleFactGuess = useCallback((guessedMonarchId: number) => {
    if (gameState !== 'playing' || !monarchs[currentRound]) return;
    clearTimer();
    audioService.stopTimerAudio();
    const monarch = monarchs[currentRound];
    const correctMonarchId = monarch.id;
    const timedOut = guessedMonarchId === 0;
    const isCorrect = !timedOut && guessedMonarchId === correctMonarchId;
  
    if (isCorrect) {
      audioService.playCorrectSound();
      setScore(prevScore => prevScore + 1);
      setTotalTimeLeft(prev => prev + timeLeftRef.current);
      setShowConfetti(true);
    } else {
      audioService.playIncorrectSound();
    }
  
    const guess: AnyLastGuess = { type: 'fact', isCorrect, guessedMonarchId, correctMonarchId, timedOut };
    recordAnswerOutcome(monarch, guess);
    setLastGuess(guess);
  }, [monarchs, currentRound, clearTimer, gameState, recordAnswerOutcome]);

  // Handle the transition to the feedback screen after a short delay
  useEffect(() => {
    if (lastGuess && gameState === 'playing') {
      const timer = setTimeout(() => {
        setGameState('feedback');
      }, 1500); // 1.5 second delay to show visual feedback

      return () => clearTimeout(timer);
    }
  }, [lastGuess, gameState]);

  // Play tension/clock audio as the 30-second timer progresses to zero
  useEffect(() => {
    if (gameState === 'playing' && !isAdmin && !lastGuess) {
      audioService.onTimerTick(timeLeft);
    } else {
      audioService.stopTimerAudio();
    }
  }, [timeLeft, gameState, isAdmin, lastGuess]);

  useEffect(() => {
    if (gameState === 'playing' && !isAdmin) {
      setTimeLeft(activeEraConfig.roundDuration);
      timerIdRef.current = window.setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            if(gameMode === 'year') {
              handleYearGuess(0);
            } else if (gameMode === 'monarch') {
              handleMonarchGuess(0);
            } else { // 'fact'
              handleFactGuess(0);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearTimer();
      if (gameState === 'playing') {
        setTimeLeft(activeEraConfig.roundDuration);
      }
    }

    return clearTimer;
  }, [gameState, currentRound, isAdmin, gameMode, activeEraConfig.roundDuration, handleYearGuess, handleMonarchGuess, handleFactGuess, clearTimer]);

  const nextRound = useCallback(() => {
    audioService.init();
    audioService.stopTimerAudio();
    setShowConfetti(false);

    if (activeGameOptions.roundLength === 'endless') {
      if (currentRound + 1 >= gameMonarchIds.length) {
        const moreBatch = gameMode === 'monarch'
          ? getSuccessorGameMonarchs(allMonarchsData, { era: activeGameOptions.era, roundLength: 'endless' })
          : getGameMonarchs(allMonarchsData, { era: activeGameOptions.era, roundLength: 'endless' });
        if (moreBatch.length > 0) {
          setGameMonarchIds(prev => [...prev, ...moreBatch.map(m => m.id)]);
        }
      }
      setCurrentRound(prev => prev + 1);
      setLastGuess(null);
      setTypedYear('');
      setGameState('playing');
      window.scrollTo(0, 0);
      return;
    }

    const totalGameRounds = monarchs.length || ROUNDS_PER_GAME;
    if (currentRound + 1 < totalGameRounds) {
      setCurrentRound(prev => prev + 1);
      setLastGuess(null);
      setTypedYear('');
      setGameState('playing');
      window.scrollTo(0, 0);
    } else {
      finishGame(score, totalGameRounds, maxRunStreakRef.current);
    }
  }, [activeGameOptions, currentRound, gameMonarchIds.length, gameMode, allMonarchsData, monarchs.length, finishGame, score]);

  const handleFinishEndless = useCallback(() => {
    finishGame(score, roundResults.length, maxRunStreakRef.current);
  }, [finishGame, score, roundResults.length]);

  const handleStopGame = useCallback(() => {
    audioService.stopTimerAudio();
    setGameState('start');
  }, []);

  const handleTypedGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (gameState !== 'playing' || !typedYear.trim()) return;

    if (typedYear === '568082') {
      setIsAdmin(true);
      const currentMonarchInGame = monarchs[currentRound];
      if (currentMonarchInGame) {
        const indexInAll = allMonarchsData.findIndex(m => m.id === currentMonarchInGame.id);
        setAdminViewIndex(indexInAll >= 0 ? indexInAll : 0);
      } else {
        setAdminViewIndex(0);
      }
      setTypedYear('');
      return;
    }

    if (typedYear === '000000') {
      setIsAdmin(false);
      setTypedYear('');
      return;
    }
    
    const year = parseInt(typedYear, 10);
    if (!isNaN(year)) {
      handleYearGuess(year);
    }
  };

  const handleAdminViewChange = useCallback((newIndexValue: string) => {
    const newIndex = parseInt(newIndexValue, 10);
    if (isNaN(newIndex)) return;

    setAdminViewIndex(newIndex);
    setLastGuess(null);
    setTypedYear('');
    setSaveMessage('');
    if (gameState === 'start' || gameState === 'end') {
        setGameState('playing');
    }
  }, [gameState]);
  
  const handleAdminNav = useCallback((direction: 'next' | 'prev') => {
    if (!isAdmin) return;
    setAdminViewIndex(prevIndex => (direction === 'next' ? (prevIndex + 1) % allMonarchsData.length : (prevIndex - 1 + allMonarchsData.length) % allMonarchsData.length));
    setLastGuess(null);
    setTypedYear('');
    setSaveMessage('');
    if (gameState === 'start' || gameState === 'end') {
        setGameState('playing');
    }
  }, [isAdmin, gameState, allMonarchsData]);

  const handlePortraitUpload = useCallback((monarchId: number, newImageUrl: string) => {
    if (!isAdmin) return;
    setStagedPortraitChanges(prev => ({ ...prev, [monarchId]: newImageUrl }));
  }, [isAdmin]);

  const handleCoatOfArmsUpload = useCallback((monarchId: number, newImageUrl: string) => {
    if (!isAdmin) return;
    setStagedCoatOfArmsChanges(prev => ({ ...prev, [monarchId]: newImageUrl }));
  }, [isAdmin]);

  const handleSaveChanges = useCallback(() => {
    const changesExist = Object.keys(stagedPortraitChanges).length > 0 || Object.keys(stagedCoatOfArmsChanges).length > 0;
    if (!isAdmin || !changesExist) return;
    
    const updatedMonarchsData = allMonarchsData.map(monarch => {
      const updatedMonarch = { ...monarch };
      if (stagedPortraitChanges[monarch.id]) {
        updatedMonarch.imageUrl = stagedPortraitChanges[monarch.id];
      }
      if (stagedCoatOfArmsChanges[monarch.id]) {
        updatedMonarch.coatOfArmsUrl = stagedCoatOfArmsChanges[monarch.id];
      }
      return updatedMonarch;
    });

    const fileContent = `import { Monarch } from '../types';
import { ROUNDS_PER_GAME } from '../constants';

// This file can be updated via the in-game admin panel.
export const allMonarchs: Monarch[] = ${JSON.stringify(updatedMonarchsData, null, 2)};

export const getGameMonarchs = (sourceMonarchs: Monarch[]): Monarch[] => {
  const shuffled = [...sourceMonarchs].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, ROUNDS_PER_GAME);
};`;

    const blob = new Blob([fileContent], { type: 'application/typescript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gameService.ts';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setAllMonarchsData(updatedMonarchsData);
    setStagedPortraitChanges({});
    setStagedCoatOfArmsChanges({});
    setSaveMessage('File downloaded! Replace services/gameService.ts in your project folder to save changes.');
    setTimeout(() => setSaveMessage(''), 8000);
  }, [isAdmin, allMonarchsData, stagedPortraitChanges, stagedCoatOfArmsChanges]);

  const handleDataUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadMessage(`Reading ${file.name}...`);

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (content) {
        const parsedMonarchs = parseMonarchsFromFile(content);
        if (parsedMonarchs) {
          setAllMonarchsData(parsedMonarchs);
          setUploadMessage(`Success! Loaded ${parsedMonarchs.length} monarchs from ${file.name}. Changes are for the current session only.`);
          setAdminViewIndex(0); // Reset index to avoid out-of-bounds
        } else {
          setUploadMessage(`Failed to parse ${file.name}. Please ensure it's a valid gameService.ts file.`);
        }
      } else {
        setUploadMessage(`File ${file.name} appears to be empty.`);
      }
      setTimeout(() => setUploadMessage(''), 8000);
    };
    reader.onerror = () => {
      setUploadMessage(`Error reading file ${file.name}.`);
      setTimeout(() => setUploadMessage(''), 8000);
    };
    reader.readAsText(file);

    event.target.value = '';
  }, []);

  const handlePreviousMonarch = useCallback(() => handleAdminNav('prev'), [handleAdminNav]);
  const handleNextMonarch = useCallback(() => handleAdminNav('next'), [handleAdminNav]);

  const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

  const handleLearnMore = useCallback(async (monarch: Monarch) => {
    ragAbortRef.current?.abort();
    const abortController = new AbortController();
    ragAbortRef.current = abortController;

    const targetLanguage = i18n.language?.startsWith('zh') ? 'Chinese' : i18n.language?.startsWith('ar') ? 'Arabic' : i18n.language?.startsWith('es') ? 'Spanish' : i18n.language?.startsWith('hi') ? 'Hindi' : i18n.language?.startsWith('ja') ? 'Japanese' : i18n.language?.startsWith('fr') ? 'French' : 'English';
    const cacheKey = `${monarch.name.trim().toLowerCase()}::${targetLanguage.toLowerCase()}`;

    if (!ragCacheRef.current) {
      ragCacheRef.current = readLearnMoreCache();
    }
    const cached = ragCacheRef.current.get(cacheKey);
    if (cached && cached.expiresAt > Date.now() && cached.text.trim()) {
      setIsRagModalOpen(true);
      setIsRagLoading(false);
      setIsRagStreaming(false);
      setRagContent({ title: monarch.name, text: cached.text, imageUrl: monarch.imageUrl });
      setRagSources(cached.sources);
      return;
    }

    setIsRagModalOpen(true);
    setIsRagLoading(true);
    setIsRagStreaming(false);
    setRagContent({ title: monarch.name, text: '', imageUrl: monarch.imageUrl });
    setRagSources([]);

    try {
      const response = await fetch(`${apiBaseUrl}/api/monarch/learn-more`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream, application/json',
        },
        body: JSON.stringify({
          monarchName: monarch.name,
          targetLanguage,
          stream: true,
        }),
        signal: abortController.signal,
      });

      const contentType = response.headers.get('content-type') || '';

      if (response.ok && contentType.includes('text/event-stream') && response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let accumulatedText = '';
        let accumulatedSources: GroundingSource[] = [];
        let streamError: string | null = null;

        const processBlock = (block: string) => {
          const lines = block.split('\n');
          let eventType = 'message';
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;
          const payload = JSON.parse(dataLines.join('\n')) as {
            text?: string;
            sources?: GroundingSource[];
            error?: string;
          };

          if (eventType === 'chunk' && typeof payload.text === 'string' && payload.text) {
            if (!accumulatedText) {
              setIsRagLoading(false);
              setIsRagStreaming(true);
            }
            accumulatedText += payload.text;
            setRagContent({
              title: monarch.name,
              text: accumulatedText,
              imageUrl: monarch.imageUrl,
            });
          } else if (eventType === 'sources' && Array.isArray(payload.sources)) {
            accumulatedSources = payload.sources;
            setRagSources(accumulatedSources);
          } else if (eventType === 'error') {
            streamError = payload.error || 'Failed to fetch monarch history.';
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';
          for (const part of parts) {
            if (part.trim()) {
              processBlock(part);
            }
          }
        }
        if (buffer.trim()) {
          processBlock(buffer);
        }

        if (abortController.signal.aborted) return;

        if (streamError && !accumulatedText) {
          throw new Error(streamError);
        }

        if (accumulatedText.trim()) {
          ragCacheRef.current.set(cacheKey, {
            text: accumulatedText.trim(),
            sources: accumulatedSources,
            expiresAt: Date.now() + LEARN_MORE_CACHE_TTL_MS,
          });
          writeLearnMoreCache(ragCacheRef.current);
        }
        return;
      }

      const data = contentType.includes('application/json') ? await response.json() : null;
      if (!response.ok || !data) {
        if (!contentType.includes('application/json')) {
          throw new Error(
            `Backend API route /api/monarch/learn-more is unavailable on this host (HTTP ${response.status}).`
          );
        }
        throw new Error(data?.error || `Request failed with status ${response.status}`);
      }

      const text = data.text || '';
      const sources: GroundingSource[] = Array.isArray(data.sources) ? data.sources : [];
      setRagContent({ title: monarch.name, text, imageUrl: monarch.imageUrl });
      setRagSources(sources);

      if (text.trim()) {
        ragCacheRef.current.set(cacheKey, {
          text: text.trim(),
          sources,
          expiresAt: Date.now() + LEARN_MORE_CACHE_TTL_MS,
        });
        writeLearnMoreCache(ragCacheRef.current);
      }
    } catch (error) {
      if (abortController.signal.aborted) return;
      console.error("Error fetching data from Gemini API", error);
      const detail = error instanceof Error && error.message ? `\n\n(${error.message})` : '';
      setRagContent({
        title: monarch.name,
        text: `${t("Sorry, I couldn't fetch more information at this time. Please check your API key and network connection.")}${detail}`,
        imageUrl: monarch.imageUrl,
      });
    } finally {
      if (!abortController.signal.aborted) {
        setIsRagLoading(false);
        setIsRagStreaming(false);
      }
    }
  }, [apiBaseUrl, t, i18n.language]);

  const closeRagModal = () => {
    ragAbortRef.current?.abort();
    setIsRagModalOpen(false);
    setIsRagLoading(false);
    setIsRagStreaming(false);
  };

  const getPeriodForMonarch = (monarch: Monarch | undefined): (typeof HISTORICAL_PERIODS)[0] | null => {
    if (!monarch) return null;
    return HISTORICAL_PERIODS.find(p => monarch.reignStart >= p.start && monarch.reignStart <= p.end) || null;
  };
  
  const currentMonarch = isAdmin ? allMonarchsData[adminViewIndex] : monarchs[currentRound];
  const currentPeriod = useMemo(() => getPeriodForMonarch(currentMonarch), [currentMonarch]);
  const stagedChangesCount = Object.keys(stagedPortraitChanges).length + Object.keys(stagedCoatOfArmsChanges).length;

  const factGuesserOptions = useMemo(() => {
      if (gameMode !== 'fact' || !currentMonarch) return [];

      const correct = currentMonarch;
      let distractors: Monarch[] = [];

      if (activeGameOptions.era !== 'all') {
        const eraPool = filterMonarchsByEra(allMonarchsData, activeGameOptions.era);
        distractors = eraPool
          .filter(m => m.id !== correct.id)
          .sort(() => 0.5 - Math.random())
          .slice(0, 3);
      } else {
        distractors = allMonarchsData
          .filter(m => m.id !== correct.id && Math.abs(m.reignStart - correct.reignStart) < 100)
          .sort(() => 0.5 - Math.random())
          .slice(0, 3);
      }

      if (distractors.length < 3) {
        const fallbackDistractors = allMonarchsData
          .filter(m => m.id !== correct.id && !distractors.some(d => d.id === m.id))
          .sort((a, b) => Math.abs(a.reignStart - correct.reignStart) - Math.abs(b.reignStart - correct.reignStart))
          .slice(0, 3 - distractors.length);
        distractors.push(...fallbackDistractors);
      }

      return [correct, ...distractors].sort(() => 0.5 - Math.random());
  }, [gameMode, currentMonarch, allMonarchsData, activeGameOptions.era]);

  const successorCandidateMonarchs = useMemo(() => {
    if (activeGameOptions.era === 'all') return allMonarchsData;
    const eraMonarchs = filterMonarchsByEra(allMonarchsData, activeGameOptions.era);
    const allowedIds = new Set<number>(eraMonarchs.map(m => m.id));
    eraMonarchs.forEach(m => {
      const idx = allMonarchsData.findIndex(item => item.id === m.id);
      if (idx >= 0 && idx + 1 < allMonarchsData.length) {
        allowedIds.add(allMonarchsData[idx + 1].id);
      }
    });
    return allMonarchsData.filter(m => allowedIds.has(m.id));
  }, [allMonarchsData, activeGameOptions.era]);

  const renderGameScreen = () => {
    const isEndlessRun = activeGameOptions.roundLength === 'endless';
    const isPracticeRun = Boolean(activeGameOptions.practiceMonarchs && activeGameOptions.practiceMonarchs.length > 0);
    const isDailyRun = Boolean(activeGameOptions.isDailyChallenge);
    const isHallOfFameEligible =
      !isPracticeRun &&
      activeGameOptions.era === 'all' &&
      activeGameOptions.roundLength === 10 &&
      monarchs.length === ROUNDS_PER_GAME;
    const scoreboardSubtitle = isDailyRun
      ? t('Daily Challenge', 'Daily Challenge')
      : isPracticeRun
        ? t('Practice Missed', 'Practice Missed')
        : activeGameOptions.era !== 'all'
          ? t(activeGameOptions.era)
          : undefined;
    const modalsOpen = isRagModalOpen || isInstructionsOpen || isProgressOpen;

    switch (gameState) {
      case 'start':
        return (
          <StartScreen
            onStart={startGame}
            monarchs={allMonarchsData}
            progress={progress}
            selectedEra={selectedEra}
            onSelectEra={setSelectedEra}
            selectedRoundLength={selectedRoundLength}
            onSelectRoundLength={setSelectedRoundLength}
            onShowInstructions={openInstructions}
            onOpenProgress={openProgress}
            onReview={handleReview}
            onPrivacy={handlePrivacy}
            onTerms={handleTerms}
            onShowHallOfFame={handleHallOfFame}
            onShowFamilyTree={() => handleFamilyTree(undefined, 'start')}
          />
        );
      case 'review':
        return (
          <ReviewScreen
            monarchs={allMonarchsData}
            onExit={handleExitReview}
            onLearnMore={handleLearnMore}
            onShowFamilyTree={(m) => handleFamilyTree(m.id, 'review')}
          />
        );
      case 'family-tree':
        return <FamilyTree monarchs={allMonarchsData} onBack={handleExitFamilyTree} initialMonarchId={familyTreeMonarchId} />;
      case 'privacy':
        return <PrivacyPolicy onBack={handleExitReview} />;
      case 'terms':
        return <TermsOfService onBack={handleExitReview} />;
      case 'hall-of-fame':
        return <HallOfFame onBack={handleExitReview} />;
      case 'end':
        return (
          <EndScreen
            score={score}
            totalRounds={isEndlessRun ? roundResults.length : monarchs.length}
            timeLeft={totalTimeLeft}
            gameMode={gameMode}
            roundResults={roundResults}
            allMonarchs={allMonarchsData}
            maxStreak={maxRunStreak}
            isNewPersonalBest={isNewPersonalBest}
            isDailyChallenge={isDailyRun}
            isPractice={isPracticeRun}
            eraLabel={activeGameOptions.era !== 'all' ? t(activeGameOptions.era) : undefined}
            isHallOfFameEligible={isHallOfFameEligible}
            onRestart={() => setGameState('start')}
            onShowHallOfFame={handleHallOfFame}
            onLearnMore={handleLearnMore}
            onShowFamilyTree={(m) => handleFamilyTree(m.id, 'end')}
            onPracticeMissed={handlePracticeMissed}
          />
        );
      case 'playing':
      case 'feedback':
        if (!currentMonarch) return null;
        const incorrectAnswers = roundResults.filter(r => !r.guess.isCorrect).length;
        return (
          <div className={`w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-start min-h-screen ${gameMode === 'year' ? 'pt-28 sm:pt-32 pb-2' : gameMode === 'monarch' ? 'pt-24 sm:pt-28 pb-8' : 'pt-28 sm:pt-32 pb-8'}`}>
            {isAdmin && (
              <div className="fixed top-24 right-4 bg-purple-900/80 p-2 rounded border border-purple-600 z-50 shadow-lg flex flex-col items-center gap-2 w-48">
                <p className="font-mono text-sm text-yellow-300">Admin: {currentMonarch.reignStart}</p>
                 <select
                  value={adminViewIndex}
                  onChange={(e) => handleAdminViewChange(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
                  aria-label="Select monarch to view"
                >
                  {allMonarchsData.map((monarch, index) => (
                    <option key={monarch.id} value={index}>
                      {monarch.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button onClick={handlePreviousMonarch} className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-200 transition-colors" aria-label="Previous Monarch">&lt; Prev</button>
                  <button onClick={handleNextMonarch} className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-200 transition-colors" aria-label="Next Monarch">Next &gt;</button>
                </div>

                {stagedChangesCount > 0 && (
                  <div className="flex flex-col gap-2 w-full mt-2 pt-2 border-t border-purple-700">
                    <p className="text-xs font-bold text-slate-200 text-center">Pending Changes</p>
                    <p className="text-xs text-slate-300 text-center">{stagedChangesCount} pending change{stagedChangesCount > 1 ? 's' : ''}</p>
                    <button onClick={handleSaveChanges} className="px-2 py-1 text-xs bg-green-600 hover:bg-green-500 rounded text-white font-bold transition-colors" aria-label="Download updated data file">Download File</button>
                    <button onClick={() => { setStagedPortraitChanges({}); setStagedCoatOfArmsChanges({}); setSaveMessage(''); }} className="px-2 py-1 text-xs bg-red-700 hover:bg-red-600 rounded text-slate-200 transition-colors" aria-label="Discard all pending changes">Discard All</button>
                  </div>
                )}
                {saveMessage && (
                  <div className="w-full mt-2 p-2 bg-slate-700 border border-slate-600 rounded text-center text-xs text-slate-200">
                      <p className="font-bold mb-1">Data Saved!</p>
                      <p>{saveMessage}</p>
                  </div>
                )}
                
                <div className="flex flex-col gap-2 w-full mt-2 pt-2 border-t border-purple-700">
                  <p className="text-xs font-bold text-slate-200 text-center">Game Data</p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 rounded text-slate-200 transition-colors"
                    aria-label="Import monarch data file"
                  >
                    Import `gameService.ts`
                  </button>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleDataUpload}
                    className="hidden"
                    accept=".ts,application/typescript"
                  />
                </div>
                {uploadMessage && (
                    <div className="w-full mt-2 p-2 bg-slate-700 border border-slate-600 rounded text-center text-xs text-slate-200">
                        <p>{uploadMessage}</p>
                    </div>
                )}
              </div>
            )}
            <Scoreboard
              score={score}
              incorrect={incorrectAnswers}
              round={currentRound + 1}
              totalRounds={isEndlessRun ? 'endless' : monarchs.length || ROUNDS_PER_GAME}
              timeLeft={timeLeft}
              roundDuration={activeEraConfig.roundDuration}
              isAdmin={isAdmin}
              isMuted={isMuted}
              onToggleMute={handleToggleMute}
              title={gameMode === 'year' ? t('Guess the Year') : gameMode === 'monarch' ? t('Guess the Successor') : t('Guess the Monarch')}
              subtitle={scoreboardSubtitle}
              streak={currentStreak}
            />
            
            <div className={`w-full flex flex-col ${gameMode === 'year' ? 'md:flex-row md:items-center md:justify-center gap-4 lg:gap-8 mt-3 sm:mt-4' : gameMode === 'monarch' ? 'items-center justify-start gap-2.5 sm:gap-3 mt-1 sm:mt-1.5' : 'lg:flex-row lg:items-center lg:justify-center gap-8 mt-4'}`}>
              <div className={`${gameMode === 'year' ? 'w-auto mx-auto md:mx-0 flex-shrink-0' : gameMode === 'monarch' ? 'w-full flex justify-center flex-shrink-0' : 'w-full max-w-sm mx-auto lg:mx-0 flex-shrink-0'}`}>
                {gameMode === 'fact' && gameState === 'playing' ? (
                   <div className="p-8 bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 w-full min-h-[500px] flex flex-col justify-center text-center animate-fade-in-up">
                      <p className="text-xl text-slate-400 font-light mb-4">{t("Which monarch...")}</p>
                      <blockquote className="text-3xl text-white font-serif italic leading-snug">
                          "{t(currentMonarch.context)}"
                      </blockquote>
                  </div>
                ) : (
                  <MonarchCard
                    monarch={currentMonarch}
                    showReign={gameState === 'feedback' || isAdmin}
                    isAdmin={isAdmin}
                    size={gameMode === 'year' ? 'compact' : gameMode === 'monarch' ? 'medium' : 'default'}
                    onPortraitUpload={handlePortraitUpload}
                    stagedPortraitUrl={stagedPortraitChanges[currentMonarch?.id]}
                    onCoatOfArmsUpload={handleCoatOfArmsUpload}
                    stagedCoatOfArmsUrl={stagedCoatOfArmsChanges[currentMonarch?.id]}
                  />
                )}
              </div>

              <div className={`w-full ${gameMode === 'year' ? 'md:max-w-md mt-2 md:mt-0' : gameMode === 'monarch' ? 'max-w-2xl mx-auto mt-0' : 'lg:max-w-md mt-8 lg:mt-0'}`}>
                {gameState === 'feedback' ? (
                  <Feedback
                    lastGuess={lastGuess!}
                    onNext={nextRound}
                    monarch={currentMonarch}
                    onLearnMore={handleLearnMore}
                    onShowFamilyTree={(m) => handleFamilyTree(m.id, 'feedback')}
                    allMonarchs={allMonarchsData}
                    onStop={handleStopGame}
                    isEndless={isEndlessRun}
                    onFinishEndless={handleFinishEndless}
                    disableShortcuts={modalsOpen}
                    compact={gameMode === 'monarch'}
                  />
                ) : (
                   <div className={`${gameMode === 'year' ? 'p-3.5 sm:p-4' : gameMode === 'monarch' ? 'p-3.5 sm:p-4' : 'p-6'} bg-slate-800/50 rounded-2xl border border-slate-700/50 animate-fade-in-up`}>
                    {gameMode === 'year' ? (
                       <>
                        <p className="text-sm sm:text-base text-slate-300 font-light mb-2 text-center">{t("Place {{name}} on the timeline, or enter the year below.", { name: t(currentMonarch.name) })}</p>
                        <form onSubmit={handleTypedGuess} className="flex flex-col sm:flex-row items-center gap-2.5 w-full">
                            <input type="number" value={typedYear} onChange={(e) => setTypedYear(e.target.value)} disabled={gameState !== 'playing'} placeholder={t("e.g., 1603")} className="bg-slate-700/50 border border-slate-600 rounded-lg px-3 py-1.5 text-white text-sm sm:text-base w-full sm:flex-grow text-center focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300 disabled:opacity-50" aria-label="Enter reign start year" />
                            <button type="submit" disabled={gameState !== 'playing' || !typedYear.trim()} className="w-full sm:w-auto px-4 py-1.5 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100 focus:outline-none focus:ring-4 focus:ring-blue-500/50 text-sm sm:text-base">{t("Submit")}</button>
                        </form>
                       </>
                    ) : gameMode === 'monarch' ? (
                       <>
                        <p className="text-base sm:text-lg text-slate-300 font-light mb-3 text-center">{t("Who was the successor to {{name}}?", { name: t(currentMonarch.name) })}</p>
                         <NextMonarchGuesser monarchs={successorCandidateMonarchs} onSubmit={handleMonarchGuess} disabled={gameState !== 'playing'} lastGuess={lastGuess} />
                       </>
                    ) : (
                       <>
                        <p className="text-lg md:text-xl text-slate-300 font-light mb-4 text-center">{t("Who is it?")}</p>
                        <MonarchGuesser options={factGuesserOptions} onSubmit={handleFactGuess} disabled={gameState !== 'playing'} lastGuess={lastGuess} disableShortcuts={modalsOpen} />
                       </>
                    )}
                   </div>
                )}
              </div>
            </div>
            
            {gameMode === 'year' && (
              <div className="w-full mt-1.5 sm:mt-2.5">
                 <Timeline
                   onGuess={handleYearGuess}
                   disabled={gameState !== 'playing'}
                   lastGuess={lastGuess?.type === 'year' ? lastGuess : null}
                   allMonarchs={monarchs}
                   startYear={activeEraConfig.startYear}
                   endYear={activeEraConfig.endYear}
                   yearTolerance={activeEraConfig.yearTolerance}
                   tickStep={activeEraConfig.tickStep}
                   activeEra={activeGameOptions.era}
                 />
              </div>
            )}
          </div>
        );
    }
  };

  return (
    <main className={`min-h-screen w-full text-white font-sans flex justify-center ${gameState === 'playing' || gameState === 'feedback' ? 'items-start' : 'items-center'}`}>
      <DynamicBackground period={gameState === 'start' || gameState === 'end' ? null : currentPeriod} />
      {showConfetti && <Confetti />}
      <Suspense fallback={<ScreenLoader />}>
        {renderGameScreen()}
      </Suspense>
      {isRagModalOpen && (
        <Suspense fallback={null}>
          <RAGModal
            isOpen={isRagModalOpen}
            isLoading={isRagLoading}
            isStreaming={isRagStreaming}
            content={ragContent}
            sources={ragSources}
            onClose={closeRagModal}
          />
        </Suspense>
      )}
      {isProgressOpen && (
        <Suspense fallback={null}>
          <ProgressModal
            isOpen={isProgressOpen}
            onClose={closeProgress}
            progress={progress}
            monarchs={allMonarchsData}
            onSelectEra={setSelectedEra}
            onResetProgress={handleResetProgress}
          />
        </Suspense>
      )}
      <InstructionsModal
        isOpen={isInstructionsOpen}
        onClose={closeInstructions}
      />
      <OfflineIndicator />
    </main>
  );
};

export default App;
