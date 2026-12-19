export interface Monarch {
  id: number;
  name: string;
  house: string;
  reignStart: number;
  reignEnd: number | null; // Can be null for the current monarch
  context: string;
  title: string;
  imageUrl?: string;
  coatOfArmsUrl?: string;
}

export type GameState = 'start' | 'playing' | 'feedback' | 'end' | 'review' | 'privacy' | 'terms' | 'hall-of-fame' | 'family-tree';

export type GameMode = 'year' | 'monarch' | 'fact';

export type EraFilter =
  | 'all'
  | 'Anglo-Saxon & Danish'
  | 'Norman & Plantagenet'
  | 'Tudor'
  | 'Stuart'
  | 'Hanover & Windsor';

export type RoundLength = 5 | 10 | 20 | 'endless';

export interface GameOptions {
  era: EraFilter;
  roundLength: RoundLength;
  isDailyChallenge?: boolean;
  practiceMonarchs?: Monarch[];
}

export interface ScoreEntry {
  name: string;
  score: number;
  timeLeft: number;
  date: string;
}

export interface LeaderboardData {
  year: ScoreEntry[];
  monarch: ScoreEntry[];
  fact: ScoreEntry[];
}

export interface LastYearGuess {
  type: 'year';
  isCorrect: boolean;
  guessedYear: number;
  correctYear: number;
  timedOut?: boolean;
}

export interface LastMonarchGuess {
  type: 'monarch';
  isCorrect: boolean;
  guessedMonarchId: number;
  correctMonarchId: number;
  timedOut?: boolean;
}

export interface LastFactGuess {
  type: 'fact';
  isCorrect: boolean;
  guessedMonarchId: number;
  correctMonarchId: number;
  timedOut?: boolean;
}

export type AnyLastGuess = LastYearGuess | LastMonarchGuess | LastFactGuess;

export interface RoundResult {
  monarch: Monarch;
  guess: AnyLastGuess;
}

export interface ModePersonalBest {
  bestScore: number;
  bestTotal: number;
  bestAccuracy: number;
  bestStreak: number;
  gamesPlayed: number;
}

export interface EraMasteryStats {
  gamesPlayed: number;
  correct: number;
  attempted: number;
  bestScore: number;
  bestTotal: number;
  bestAccuracy: number;
  masteredMonarchIds: number[];
}

export interface PlayerProgress {
  dailyStreak: number;
  bestDailyStreak: number;
  lastDailyDate: string | null;
  dailyCompletedDate: string | null;
  dailyBestScore: number | null;
  bestAnswerStreak: number;
  totalGamesPlayed: number;
  totalCorrect: number;
  totalAnswered: number;
  personalBests: Record<GameMode, ModePersonalBest>;
  eraMastery: Record<EraFilter, EraMasteryStats>;
}