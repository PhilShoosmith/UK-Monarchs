import React, { useState, useEffect, useMemo } from 'react';
import { GameMode, Monarch, RoundResult } from '../types';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useTranslation } from 'react-i18next';
import {
  Flame,
  Trophy,
  Calendar,
  RotateCcw,
  BookOpen,
  Sparkles,
  CheckCircle2,
  XCircle,
  GitBranch,
  Filter,
} from 'lucide-react';

interface EndScreenProps {
  score: number;
  totalRounds: number;
  timeLeft: number;
  gameMode: GameMode;
  roundResults: RoundResult[];
  allMonarchs: Monarch[];
  maxStreak: number;
  isNewPersonalBest: boolean;
  isDailyChallenge?: boolean;
  isPractice?: boolean;
  eraLabel?: string;
  isHallOfFameEligible: boolean;
  onRestart: () => void;
  onShowHallOfFame: () => void;
  onLearnMore: (monarch: Monarch) => void;
  onShowFamilyTree: (monarch: Monarch) => void;
  onPracticeMissed: (missedMonarchs: Monarch[]) => void;
}

const RoundReviewRow: React.FC<{
  roundNumber: number;
  result: RoundResult;
  allMonarchs: Monarch[];
  onLearnMore: (monarch: Monarch) => void;
  onShowFamilyTree: (monarch: Monarch) => void;
}> = ({ roundNumber, result, allMonarchs, onLearnMore, onShowFamilyTree }) => {
  const { t } = useTranslation();
  const [imgFailed, setImgFailed] = useState(false);
  const { monarch, guess } = result;
  const isCorrect = guess.isCorrect;

  const summary = useMemo(() => {
    if (guess.type === 'year') {
      if (guess.timedOut) {
        return t("Timed out · Reigned from {{year}}", {
          year: guess.correctYear,
          defaultValue: `Timed out · Reigned from ${guess.correctYear}`,
        });
      }
      if (isCorrect) {
        const diff = Math.abs(guess.guessedYear - guess.correctYear);
        return diff === 0
          ? t("Exact match · Reigned from {{correct}}", {
              correct: guess.correctYear,
              defaultValue: `Exact match · Reigned from ${guess.correctYear}`,
            })
          : t("Guessed {{guessed}} · Reigned from {{correct}}", {
              guessed: guess.guessedYear,
              correct: guess.correctYear,
              defaultValue: `Guessed ${guess.guessedYear} · Reigned from ${guess.correctYear}`,
            });
      }
      return t("Guessed {{guessed}} · Reigned from {{correct}}", {
        guessed: guess.guessedYear,
        correct: guess.correctYear,
        defaultValue: `Guessed ${guess.guessedYear} · Reigned from ${guess.correctYear}`,
      });
    }

    const correctMonarch = allMonarchs.find(m => m.id === guess.correctMonarchId);
    const guessedMonarch = allMonarchs.find(m => m.id === guess.guessedMonarchId);
    const correctName = correctMonarch ? t(correctMonarch.name) : t('Unknown');
    const guessedName = guessedMonarch ? t(guessedMonarch.name) : '';

    if (guess.type === 'monarch') {
      if (guess.timedOut) {
        return t("Timed out · Successor: {{name}}", {
          name: correctName,
          defaultValue: `Timed out · Successor: ${correctName}`,
        });
      }
      if (isCorrect) {
        return t("Correct · Successor: {{name}}", {
          name: correctName,
          defaultValue: `Correct · Successor: ${correctName}`,
        });
      }
      return t("Guessed {{guessed}} · Successor: {{correct}}", {
        guessed: guessedName || t('Unknown'),
        correct: correctName,
        defaultValue: `Guessed ${guessedName || 'Unknown'} · Successor: ${correctName}`,
      });
    }

    if (guess.timedOut) {
      return t("Timed out · Answer: {{name}}", {
        name: correctName,
        defaultValue: `Timed out · Answer: ${correctName}`,
      });
    }
    if (isCorrect) {
      return t("Correct · Identified {{name}}", {
        name: correctName,
        defaultValue: `Correct · Identified ${correctName}`,
      });
    }
    return t("Guessed {{guessed}} · Answer: {{correct}}", {
      guessed: guessedName || t('Unknown'),
      correct: correctName,
      defaultValue: `Guessed ${guessedName || 'Unknown'} · Answer: ${correctName}`,
    });
  }, [guess, isCorrect, allMonarchs, t]);

  const reignSpan = `${monarch.reignStart}–${monarch.reignEnd ?? t('Present')}`;

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 rounded-lg border text-left transition-colors ${
        isCorrect
          ? 'bg-slate-900/60 border-emerald-500/25'
          : 'bg-slate-900/75 border-rose-500/30'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-grow">
        <div className="flex flex-col items-center justify-center flex-shrink-0 w-7">
          <span className="text-[10px] font-mono text-slate-400">#{roundNumber}</span>
          {isCorrect ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5" aria-label={t('Correct')} />
          ) : (
            <XCircle className="w-4 h-4 text-rose-400 mt-0.5" aria-label={t('Wrong')} />
          )}
        </div>

        {monarch.imageUrl && !imgFailed ? (
          <img
            src={monarch.imageUrl}
            alt={t(monarch.name)}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-11 h-11 rounded-lg object-cover object-top flex-shrink-0 border border-slate-600 bg-slate-800"
          />
        ) : (
          <div className="w-11 h-11 rounded-lg flex-shrink-0 border border-slate-600 bg-slate-800 flex items-center justify-center text-slate-400 text-sm font-bold">
            👑
          </div>
        )}

        <div className="min-w-0 flex-grow">
          <div className="flex items-baseline gap-2 flex-wrap">
            <p className="font-bold text-slate-100 text-sm truncate">{t(monarch.name)}</p>
            <span className="text-[11px] text-slate-400 font-mono">{reignSpan}</span>
          </div>
          <p
            className={`text-xs mt-0.5 leading-snug ${
              isCorrect ? 'text-emerald-300/90' : 'text-rose-300/90'
            }`}
          >
            {summary}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5 flex-shrink-0 self-end sm:self-center">
        <button
          type="button"
          onClick={() => onLearnMore(monarch)}
          className="px-2.5 py-1.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 text-xs font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
          title={t("Learn More")}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{t("Learn More")}</span>
        </button>
        <button
          type="button"
          onClick={() => onShowFamilyTree(monarch)}
          className="px-2.5 py-1.5 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 text-xs font-semibold transition-colors inline-flex items-center gap-1 cursor-pointer"
          title={t("Family Tree")}
        >
          <GitBranch className="w-3.5 h-3.5" />
          <span>{t("Family Tree")}</span>
        </button>
      </div>
    </div>
  );
};

const EndScreen: React.FC<EndScreenProps> = ({
  score,
  totalRounds,
  timeLeft,
  gameMode,
  roundResults,
  allMonarchs,
  maxStreak,
  isNewPersonalBest,
  isDailyChallenge = false,
  isPractice = false,
  eraLabel,
  isHallOfFameEligible,
  onRestart,
  onShowHallOfFame,
  onLearnMore,
  onShowFamilyTree,
  onPracticeMissed,
}) => {
  const { t } = useTranslation();
  const [displayScore, setDisplayScore] = useState(0);
  const [playerName, setPlayerName] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');

  const indexedResults = useMemo(
    () => roundResults.map((result, index) => ({ result, roundNumber: index + 1 })),
    [roundResults]
  );

  const missedResults = useMemo(
    () => indexedResults.filter(item => !item.result.guess.isCorrect),
    [indexedResults]
  );

  const displayedReviewItems = useMemo(
    () => (reviewFilter === 'missed' ? missedResults : indexedResults),
    [reviewFilter, missedResults, indexedResults]
  );

  const practiceableMissedMonarchs = useMemo(() => {
    const seen = new Set<number>();
    const lastMonarchId = allMonarchs[allMonarchs.length - 1]?.id;
    const unique: Monarch[] = [];
    for (const { result } of missedResults) {
      if (seen.has(result.monarch.id)) continue;
      if (gameMode === 'monarch' && result.monarch.id === lastMonarchId) continue;
      seen.add(result.monarch.id);
      unique.push(result.monarch);
    }
    return unique;
  }, [missedResults, allMonarchs, gameMode]);

  const getTitleAndMessage = () => {
    const percentage = totalRounds > 0 ? (score / totalRounds) * 100 : 0;
    if (totalRounds === 0) {
      return {
        title: t("Session Complete", "Session Complete"),
        message: t("Ready for another round through British royal history?", "Ready for another round through British royal history?"),
      };
    }
    if (percentage === 100) return { title: t("A Royal Historian!"), message: t("Perfect score! Your knowledge of the monarchy is truly impeccable.") };
    if (percentage >= 80) return { title: t("Noble Scholar!"), message: t("An impressive performance! You know your kings and queens.") };
    if (percentage >= 50) return { title: t("Court Contender"), message: t("A respectable score. You're well on your way to mastering royal history.") };
    if (percentage >= 20) return { title: t("Village Commoner"), message: t("A good start, but there's more to learn about the Crown.") };
    return { title: t("A Humble Subject"), message: t("Don't be discouraged! History is a vast kingdom to explore. Try again!") };
  };

  const { title, message } = getTitleAndMessage();

  useEffect(() => {
    if (score === 0) {
      setDisplayScore(0);
      return;
    }
    let currentScore = 0;
    const stepMs = Math.max(30, Math.min(100, Math.floor(800 / score)));
    const timer = setInterval(() => {
      currentScore += 1;
      if (currentScore >= score) {
        clearInterval(timer);
        setDisplayScore(score);
      } else {
        setDisplayScore(currentScore);
      }
    }, stepMs);
    return () => clearInterval(timer);
  }, [score]);

  const handleSubmitScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || isSubmitting) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await addDoc(collection(db, 'royal_leaderboard'), {
        name: playerName.trim(),
        score: score,
        time_left: timeLeft,
        game_mode: gameMode,
        created_at: serverTimestamp()
      });

      setIsSubmitted(true);
    } catch (err) {
      console.error('Error submitting score to Firebase:', err);
      setErrorMsg(t('Submission failed. Check your connection.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-screen flex items-center justify-center relative py-10 px-4 bg-slate-900">
      <div className="fixed inset-0 bg-gradient-to-br from-indigo-900/30 via-slate-900 to-slate-900 opacity-80 pointer-events-none"></div>
      <div className="relative text-center p-6 sm:p-8 bg-slate-800/85 backdrop-blur-lg rounded-2xl shadow-2xl border border-slate-700 max-w-2xl w-full mx-auto z-10 animate-fade-in-up">
        {(isDailyChallenge || isPractice || eraLabel || isNewPersonalBest) && (
          <div className="flex flex-wrap items-center justify-center gap-2 mb-3">
            {isDailyChallenge && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <Calendar className="w-3.5 h-3.5" />
                {t("Daily Challenge Complete", "Daily Challenge Complete")}
              </span>
            )}
            {isPractice && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-300 text-xs font-bold uppercase tracking-wider">
                <RotateCcw className="w-3.5 h-3.5" />
                {t("Practice Missed", "Practice Missed")}
              </span>
            )}
            {eraLabel && !isDailyChallenge && !isPractice && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-500/20 border border-indigo-400/40 text-indigo-200 text-xs font-bold uppercase tracking-wider">
                {eraLabel}
              </span>
            )}
            {isNewPersonalBest && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                {t("New Personal Best!", "New Personal Best!")}
              </span>
            )}
          </div>
        )}

        <h2 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-500 mb-2 animate-fade-in-up animation-delay-200">
          {t("Game Over")}
        </h2>
        <h3 className="text-2xl sm:text-3xl font-bold text-slate-200 mb-2 animate-fade-in-up animation-delay-400">{title}</h3>
        <p className="text-base sm:text-lg text-slate-300 mb-5 animate-fade-in-up animation-delay-600">
          {message}
        </p>

        <div className="w-full bg-slate-900/60 rounded-xl p-4 my-5 border border-slate-700/70 animate-fade-in-up animation-delay-800">
          <div className="grid grid-cols-3 divide-x divide-slate-700 text-center">
            <div className="px-2 sm:px-4">
              <p className="text-3xl sm:text-4xl font-bold text-green-400 transition-all duration-300">
                {displayScore}
                <span className="text-base sm:text-xl text-slate-400 font-normal">/{totalRounds}</span>
              </p>
              <p className="text-slate-400 mt-1 text-xs uppercase tracking-wider">{t("Correct")}</p>
            </div>
            <div className="px-2 sm:px-4">
              <p className="text-3xl sm:text-4xl font-bold text-yellow-400 transition-all duration-300">{timeLeft}s</p>
              <p className="text-slate-400 mt-1 text-xs uppercase tracking-wider">{t("Time Left")}</p>
            </div>
            <div className="px-2 sm:px-4">
              <p className="text-3xl sm:text-4xl font-bold text-amber-400 inline-flex items-center justify-center gap-1">
                <Flame className="w-6 h-6 text-amber-400" />
                {maxStreak}
              </p>
              <p className="text-slate-400 mt-1 text-xs uppercase tracking-wider">{t("Best Streak", "Best Streak")}</p>
            </div>
          </div>
        </div>

        {/* Round-by-Round Answer Review */}
        {indexedResults.length > 0 && (
          <div className="mb-6 p-4 bg-slate-900/45 rounded-xl border border-slate-700/70 text-left animate-fade-in-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
              <div>
                <h4 className="text-sm font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t("Round-by-Round Review", "Round-by-Round Review")}</span>
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  {t("Explore each monarch's biography or jump straight to their Family Tree.", "Explore each monarch's biography or jump straight to their Family Tree.")}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <div className="inline-flex bg-slate-900 border border-slate-700 rounded-lg p-0.5">
                  <button
                    type="button"
                    onClick={() => setReviewFilter('all')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      reviewFilter === 'all'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t("All ({{count}})", { count: indexedResults.length, defaultValue: `All (${indexedResults.length})` })}
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewFilter('missed')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      reviewFilter === 'missed'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t("Missed ({{count}})", { count: missedResults.length, defaultValue: `Missed (${missedResults.length})` })}
                  </button>
                </div>

                {practiceableMissedMonarchs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onPracticeMissed(practiceableMissedMonarchs)}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition-all shadow-md inline-flex items-center justify-center gap-1.5 flex-shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>
                      {t("Practice Missed", "Practice Missed")}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {displayedReviewItems.length === 0 ? (
              <div className="p-4 rounded-lg bg-emerald-950/35 border border-emerald-500/30 text-center text-sm text-emerald-300 font-medium">
                {t("No missed rounds — a flawless reign!", "No missed rounds — a flawless reign!")}
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {displayedReviewItems.map(({ result, roundNumber }) => (
                  <RoundReviewRow
                    key={`${result.monarch.id}-${roundNumber}`}
                    roundNumber={roundNumber}
                    result={result}
                    allMonarchs={allMonarchs}
                    onLearnMore={onLearnMore}
                    onShowFamilyTree={onShowFamilyTree}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Hall of Fame Submission (Standard 10-round All Eras & Daily Challenge) */}
        {isHallOfFameEligible && score > 0 && !isSubmitted ? (
          <form onSubmit={handleSubmitScore} className="mb-6 p-4 bg-slate-900/35 rounded-xl border border-slate-700/60 animate-fade-in-up animation-delay-1000">
            <p className="text-xs sm:text-sm text-slate-300 mb-3 font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              {t("Enter your name for the Hall of Fame")}
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder={t("Your name")}
                maxLength={15}
                required
                disabled={isSubmitting}
                className="flex-grow bg-slate-700 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!playerName.trim() || isSubmitting}
                className="px-6 py-2 bg-amber-500 text-amber-950 font-bold rounded-lg hover:bg-amber-400 disabled:opacity-50 transition-all flex items-center justify-center min-w-[100px] cursor-pointer"
              >
                {isSubmitting ? (
                  <span className="w-5 h-5 border-2 border-amber-950 border-t-transparent rounded-full animate-spin"></span>
                ) : t('Submit')}
              </button>
            </div>
            {errorMsg && <p className="text-red-400 text-xs mt-2 text-left">{errorMsg}</p>}
          </form>
        ) : isSubmitted ? (
          <div className="mb-6 flex flex-col items-center gap-3 animate-fade-in">
            <div className="p-3.5 bg-green-500/10 rounded-lg border border-green-500/30 text-green-400 font-bold w-full">
              👑 {t("Score officially chronicled!")}
            </div>
            <button
              onClick={onShowHallOfFame}
              className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-2 underline underline-offset-4 decoration-amber-500/30 hover:decoration-amber-300 transition-all cursor-pointer"
            >
              {t("View Hall of Fame Leaderboard")}
            </button>
          </div>
        ) : !isHallOfFameEligible && score > 0 ? (
          <p className="text-xs text-slate-400 mb-5">
            {t("Hall of Fame entries apply to standard 10-round All Eras games.", "Hall of Fame entries apply to standard 10-round All Eras games.")}
          </p>
        ) : null}

        <div className="flex flex-col sm:flex-row justify-center gap-3">
          {practiceableMissedMonarchs.length > 0 && (
            <button
              type="button"
              onClick={() => onPracticeMissed(practiceableMissedMonarchs)}
              className="px-6 py-3 bg-amber-500 text-slate-950 font-bold rounded-lg hover:bg-amber-400 transform hover:scale-105 transition-all duration-200 shadow-lg focus:outline-none focus:ring-4 focus:ring-amber-500/50 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t("Practice Missed", "Practice Missed")}</span>
            </button>
          )}
          <button
            onClick={onRestart}
            className="px-8 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-200 shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/50 cursor-pointer"
          >
            {t("Play Again")}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EndScreen;