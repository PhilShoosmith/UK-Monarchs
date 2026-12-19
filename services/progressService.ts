import { EraFilter, EraMasteryStats, GameMode, ModePersonalBest, PlayerProgress, RoundResult } from '../types';
import { getMonarchEra } from './gameService';

const STORAGE_KEY = 'uk_monarchs_progress_v1';

const ALL_ERA_KEYS: EraFilter[] = [
  'all',
  'Anglo-Saxon & Danish',
  'Norman & Plantagenet',
  'Tudor',
  'Stuart',
  'Hanover & Windsor',
];

const createEmptyModeBest = (): ModePersonalBest => ({
  bestScore: 0,
  bestTotal: 0,
  bestAccuracy: 0,
  bestStreak: 0,
  gamesPlayed: 0,
});

const createEmptyEraMastery = (): EraMasteryStats => ({
  gamesPlayed: 0,
  correct: 0,
  attempted: 0,
  bestScore: 0,
  bestTotal: 0,
  bestAccuracy: 0,
  masteredMonarchIds: [],
});

export const createDefaultProgress = (): PlayerProgress => ({
  dailyStreak: 0,
  bestDailyStreak: 0,
  lastDailyDate: null,
  dailyCompletedDate: null,
  dailyBestScore: null,
  bestAnswerStreak: 0,
  totalGamesPlayed: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  personalBests: {
    fact: createEmptyModeBest(),
    year: createEmptyModeBest(),
    monarch: createEmptyModeBest(),
  },
  eraMastery: {
    all: createEmptyEraMastery(),
    'Anglo-Saxon & Danish': createEmptyEraMastery(),
    'Norman & Plantagenet': createEmptyEraMastery(),
    Tudor: createEmptyEraMastery(),
    Stuart: createEmptyEraMastery(),
    'Hanover & Windsor': createEmptyEraMastery(),
  },
});

export const getTodayDateKey = (date: Date = new Date()): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getYesterdayDateKey = (todayKey: string): string => {
  const [y, m, d] = todayKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return getTodayDateKey(dt);
};

export const getDailyChallengeMode = (dateKey: string = getTodayDateKey()): GameMode => {
  const modes: GameMode[] = ['fact', 'year', 'monarch'];
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  return modes[hash % modes.length];
};

const sanitizeEraStats = (raw?: Partial<EraMasteryStats>): EraMasteryStats => {
  const base = createEmptyEraMastery();
  if (!raw || typeof raw !== 'object') return base;
  return {
    gamesPlayed: typeof raw.gamesPlayed === 'number' ? raw.gamesPlayed : 0,
    correct: typeof raw.correct === 'number' ? raw.correct : 0,
    attempted: typeof raw.attempted === 'number' ? raw.attempted : 0,
    bestScore: typeof raw.bestScore === 'number' ? raw.bestScore : 0,
    bestTotal: typeof raw.bestTotal === 'number' ? raw.bestTotal : 0,
    bestAccuracy: typeof raw.bestAccuracy === 'number' ? raw.bestAccuracy : 0,
    masteredMonarchIds: Array.isArray(raw.masteredMonarchIds)
      ? Array.from(new Set(raw.masteredMonarchIds.filter((id): id is number => typeof id === 'number')))
      : [],
  };
};

export const loadProgress = (): PlayerProgress => {
  if (typeof window === 'undefined') return createDefaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const defaults = createDefaultProgress();

    const personalBests: Record<GameMode, ModePersonalBest> = {
      fact: { ...defaults.personalBests.fact, ...(parsed.personalBests?.fact || {}) },
      year: { ...defaults.personalBests.year, ...(parsed.personalBests?.year || {}) },
      monarch: { ...defaults.personalBests.monarch, ...(parsed.personalBests?.monarch || {}) },
    };

    const eraMastery = {} as Record<EraFilter, EraMasteryStats>;
    for (const key of ALL_ERA_KEYS) {
      eraMastery[key] = sanitizeEraStats(parsed.eraMastery?.[key]);
    }

    const fallbackGamesPlayed =
      personalBests.fact.gamesPlayed +
      personalBests.year.gamesPlayed +
      personalBests.monarch.gamesPlayed;

    return {
      dailyStreak: typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      bestDailyStreak: typeof parsed.bestDailyStreak === 'number' ? parsed.bestDailyStreak : 0,
      lastDailyDate: typeof parsed.lastDailyDate === 'string' ? parsed.lastDailyDate : null,
      dailyCompletedDate: typeof parsed.dailyCompletedDate === 'string' ? parsed.dailyCompletedDate : null,
      dailyBestScore: typeof parsed.dailyBestScore === 'number' ? parsed.dailyBestScore : null,
      bestAnswerStreak: typeof parsed.bestAnswerStreak === 'number' ? parsed.bestAnswerStreak : 0,
      totalGamesPlayed:
        typeof parsed.totalGamesPlayed === 'number' ? parsed.totalGamesPlayed : fallbackGamesPlayed,
      totalCorrect: typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      totalAnswered: typeof parsed.totalAnswered === 'number' ? parsed.totalAnswered : 0,
      personalBests,
      eraMastery,
    };
  } catch {
    return createDefaultProgress();
  }
};

export const saveProgress = (progress: PlayerProgress): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / private mode errors
  }
};

export const resetProgress = (): PlayerProgress => {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
};

export interface RecordGameParams {
  mode: GameMode;
  era?: EraFilter;
  score: number;
  totalRounds: number;
  maxStreak: number;
  roundResults?: RoundResult[];
  isDailyChallenge?: boolean;
  isPractice?: boolean;
}

export const recordCompletedGame = ({
  mode,
  era = 'all',
  score,
  totalRounds,
  maxStreak,
  roundResults = [],
  isDailyChallenge = false,
  isPractice = false,
}: RecordGameParams): { progress: PlayerProgress; isNewPersonalBest: boolean } => {
  const prev = loadProgress();
  const nextEraMastery = {} as Record<EraFilter, EraMasteryStats>;
  for (const key of ALL_ERA_KEYS) {
    nextEraMastery[key] = {
      ...prev.eraMastery[key],
      masteredMonarchIds: [...prev.eraMastery[key].masteredMonarchIds],
    };
  }

  const next: PlayerProgress = {
    ...prev,
    personalBests: {
      fact: { ...prev.personalBests.fact },
      year: { ...prev.personalBests.year },
      monarch: { ...prev.personalBests.monarch },
    },
    eraMastery: nextEraMastery,
  };

  let isNewPersonalBest = false;

  if (totalRounds > 0) {
    next.totalGamesPlayed += 1;
    next.totalCorrect += score;
    next.totalAnswered += totalRounds;

    if (maxStreak > next.bestAnswerStreak) {
      next.bestAnswerStreak = maxStreak;
    }

    // Update per-era mastery from every answered round (works across All Eras, Specific Eras, Daily & Practice)
    const masteredSets: Record<EraFilter, Set<number>> = {
      all: new Set(next.eraMastery.all.masteredMonarchIds),
      'Anglo-Saxon & Danish': new Set(next.eraMastery['Anglo-Saxon & Danish'].masteredMonarchIds),
      'Norman & Plantagenet': new Set(next.eraMastery['Norman & Plantagenet'].masteredMonarchIds),
      Tudor: new Set(next.eraMastery.Tudor.masteredMonarchIds),
      Stuart: new Set(next.eraMastery.Stuart.masteredMonarchIds),
      'Hanover & Windsor': new Set(next.eraMastery['Hanover & Windsor'].masteredMonarchIds),
    };

    for (const r of roundResults) {
      const monarchEra = getMonarchEra(r.monarch);
      next.eraMastery[monarchEra].attempted += 1;
      next.eraMastery.all.attempted += 1;
      if (r.guess.isCorrect) {
        next.eraMastery[monarchEra].correct += 1;
        next.eraMastery.all.correct += 1;
        masteredSets[monarchEra].add(r.monarch.id);
        masteredSets.all.add(r.monarch.id);
      }
    }

    for (const key of ALL_ERA_KEYS) {
      next.eraMastery[key].masteredMonarchIds = Array.from(masteredSets[key]);
    }
  }

  if (!isPractice && totalRounds > 0) {
    const accuracy = Math.round((score / totalRounds) * 100);
    const modeBest = next.personalBests[mode];
    const hadPreviousGames = modeBest.gamesPlayed > 0;

    if (
      score > modeBest.bestScore ||
      (score === modeBest.bestScore && accuracy > modeBest.bestAccuracy)
    ) {
      if (hadPreviousGames && score > 0) {
        isNewPersonalBest = true;
      }
      modeBest.bestScore = score;
      modeBest.bestTotal = totalRounds;
      modeBest.bestAccuracy = accuracy;
    }

    if (maxStreak > modeBest.bestStreak) {
      modeBest.bestStreak = maxStreak;
    }

    modeBest.gamesPlayed += 1;

    // Track per-era game runs & best score for the played era
    const targetEraStats = next.eraMastery[era];
    targetEraStats.gamesPlayed += 1;
    if (
      accuracy > targetEraStats.bestAccuracy ||
      (accuracy === targetEraStats.bestAccuracy && score > targetEraStats.bestScore)
    ) {
      targetEraStats.bestScore = score;
      targetEraStats.bestTotal = totalRounds;
      targetEraStats.bestAccuracy = accuracy;
    }
  }

  if (isDailyChallenge && totalRounds > 0) {
    const todayKey = getTodayDateKey();
    const yesterdayKey = getYesterdayDateKey(todayKey);

    if (next.dailyCompletedDate !== todayKey) {
      if (next.lastDailyDate === yesterdayKey) {
        next.dailyStreak += 1;
      } else {
        next.dailyStreak = 1;
      }
      next.lastDailyDate = todayKey;
      next.dailyCompletedDate = todayKey;
      next.dailyBestScore = score;
      if (next.dailyStreak > next.bestDailyStreak) {
        next.bestDailyStreak = next.dailyStreak;
      }
    } else if (next.dailyBestScore === null || score > next.dailyBestScore) {
      next.dailyBestScore = score;
    }
  }

  saveProgress(next);
  return { progress: next, isNewPersonalBest };
};

export const getActiveDailyStreak = (progress: PlayerProgress): number => {
  if (!progress.lastDailyDate || progress.dailyStreak <= 0) return 0;
  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey(todayKey);
  if (progress.lastDailyDate === todayKey || progress.lastDailyDate === yesterdayKey) {
    return progress.dailyStreak;
  }
  return 0;
};
