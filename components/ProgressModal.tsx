import React, { useEffect, useState, useMemo } from 'react';
import { EraFilter, GameMode, Monarch, PlayerProgress } from '../types';
import { HISTORICAL_PERIODS, getEraGameplayConfig } from '../constants';
import { filterMonarchsByEra } from '../services/gameService';
import { getActiveDailyStreak } from '../services/progressService';
import { useTranslation } from 'react-i18next';
import {
  BarChart3,
  Trophy,
  Flame,
  Calendar,
  Target,
  Trash2,
  X,
  CheckCircle2,
  Crown,
} from 'lucide-react';

interface ProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  progress: PlayerProgress;
  monarchs: Monarch[];
  onSelectEra: (era: EraFilter) => void;
  onResetProgress: () => void;
}

const ProgressModal: React.FC<ProgressModalProps> = ({
  isOpen,
  onClose,
  progress,
  monarchs,
  onSelectEra,
  onResetProgress,
}) => {
  const { t } = useTranslation();
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const overallAccuracy = useMemo(() => {
    if (progress.totalAnswered <= 0) return 0;
    return Math.round((progress.totalCorrect / progress.totalAnswered) * 100);
  }, [progress.totalCorrect, progress.totalAnswered]);

  const activeDailyStreak = getActiveDailyStreak(progress);

  const eraRows = useMemo(() => {
    const items: Array<{
      era: EraFilter;
      label: string;
      barColor: string;
      textColor: string;
      totalMonarchs: number;
    }> = [
      {
        era: 'all',
        label: t('All Eras', 'All Eras'),
        barColor: 'bg-blue-500',
        textColor: 'text-blue-300',
        totalMonarchs: monarchs.length,
      },
      ...HISTORICAL_PERIODS.map((period) => ({
        era: period.name as EraFilter,
        label: t(period.name),
        barColor: period.timelineColor,
        textColor: period.textColor,
        totalMonarchs: filterMonarchsByEra(monarchs, period.name as EraFilter).length,
      })),
    ];

    return items.map((item) => {
      const stats = progress.eraMastery[item.era];
      const masteredCount = stats?.masteredMonarchIds?.length ?? 0;
      const masteryPct =
        item.totalMonarchs > 0
          ? Math.min(100, Math.round((masteredCount / item.totalMonarchs) * 100))
          : 0;
      const accuracyPct =
        stats && stats.attempted > 0
          ? Math.round((stats.correct / stats.attempted) * 100)
          : null;
      const config = getEraGameplayConfig(item.era);
      return {
        ...item,
        stats,
        masteredCount,
        masteryPct,
        accuracyPct,
        config,
      };
    });
  }, [monarchs, progress.eraMastery, t]);

  if (!isOpen) return null;

  const modeCards: Array<{ mode: GameMode; label: string; accent: string }> = [
    { mode: 'fact', label: t('Guess the Monarch'), accent: 'text-blue-300' },
    { mode: 'year', label: t('Guess the Year'), accent: 'text-amber-300' },
    { mode: 'monarch', label: t('Guess the Successor'), accent: 'text-purple-300' },
  ];

  const handleChooseEra = (era: EraFilter) => {
    onSelectEra(era);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="progress-modal-title"
    >
      <div
        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col animate-scale-in overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="p-4 sm:p-5 border-b border-slate-700 flex items-center justify-between gap-3 flex-shrink-0 bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="progress-modal-title"
                className="text-xl sm:text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-blue-400"
              >
                {t('Your Progress', 'Your Progress')}
              </h2>
              <p className="text-xs text-slate-400">
                {t('Personal bests, answer streaks, and per-era mastery saved locally.', 'Personal bests, answer streaks, and per-era mastery saved locally.')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700 transition-colors cursor-pointer"
            aria-label={t('Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 text-slate-200">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70 text-center">
              <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                <Crown className="w-3.5 h-3.5 text-blue-400" />
                <span>{t('Games', 'Games')}</span>
              </div>
              <p className="text-2xl font-bold text-white mt-1">{progress.totalGamesPlayed}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70 text-center">
              <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                <Target className="w-3.5 h-3.5 text-emerald-400" />
                <span>{t('Accuracy', 'Accuracy')}</span>
              </div>
              <p className="text-2xl font-bold text-emerald-300 mt-1">
                {progress.totalAnswered > 0 ? `${overallAccuracy}%` : '—'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70 text-center">
              <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('Best Streak', 'Best Streak')}</span>
              </div>
              <p className="text-2xl font-bold text-amber-300 mt-1">{progress.bestAnswerStreak}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/70 text-center">
              <div className="inline-flex items-center gap-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                <Calendar className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('Daily Streak', 'Daily Streak')}</span>
              </div>
              <p className="text-2xl font-bold text-purple-300 mt-1">
                {activeDailyStreak}
                {progress.bestDailyStreak > 0 && (
                  <span className="text-xs font-normal text-slate-400 ml-1">
                    ({t('Best', 'Best')}: {progress.bestDailyStreak})
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Personal Bests by Game Mode */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>{t('Personal Bests by Mode', 'Personal Bests by Mode')}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {modeCards.map(({ mode, label, accent }) => {
                const best = progress.personalBests[mode];
                return (
                  <div
                    key={mode}
                    className="p-3.5 rounded-xl bg-slate-900/55 border border-slate-700/70 flex flex-col justify-between"
                  >
                    <p className={`text-xs font-bold ${accent}`}>{label}</p>
                    {best.gamesPlayed > 0 ? (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-baseline justify-between">
                          <span className="text-2xl font-bold text-white">
                            {best.bestScore}
                            <span className="text-sm font-normal text-slate-400">/{best.bestTotal}</span>
                          </span>
                          <span className="text-xs font-semibold text-emerald-300">
                            {best.bestAccuracy}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>
                            {t('Streak', 'Streak')}: <strong className="text-amber-300">{best.bestStreak}</strong>
                          </span>
                          <span>
                            {best.gamesPlayed} {best.gamesPlayed === 1 ? t('game', 'game') : t('games', 'games')}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 mt-2 italic">
                        {t('No games played yet', 'No games played yet')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Per-Era Mastery */}
          <section>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>{t('Per-Era Mastery', 'Per-Era Mastery')}</span>
            </h3>
            <div className="space-y-2.5">
              {eraRows.map((row) => (
                <div
                  key={row.era}
                  className="p-3 rounded-xl bg-slate-900/55 border border-slate-700/70"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-sm font-bold ${row.textColor}`}>{row.label}</span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {row.config.displayRange.replace('Present', t('Present'))}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500">
                          {t('{{seconds}}s · ±{{years}}y', {
                            seconds: row.config.roundDuration,
                            years: row.config.yearTolerance,
                          })}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5 flex-wrap">
                        <span>
                          <strong className="text-slate-200">{row.masteredCount}/{row.totalMonarchs}</strong>{' '}
                          {t('monarchs mastered', 'monarchs mastered')}
                        </span>
                        {row.accuracyPct !== null && (
                          <span>
                            {t('Accuracy', 'Accuracy')}:{' '}
                            <strong className="text-emerald-300">{row.accuracyPct}%</strong>
                          </span>
                        )}
                        {row.stats && row.stats.gamesPlayed > 0 && (
                          <span>
                            {t('Best', 'Best')}:{' '}
                            <strong className="text-amber-300">
                              {row.stats.bestScore}/{row.stats.bestTotal}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      <span className="text-sm font-bold font-mono text-white min-w-[3rem] text-right">
                        {row.masteryPct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => handleChooseEra(row.era)}
                        className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-blue-600 border border-slate-600 hover:border-blue-500 text-slate-200 hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {t('Select Era', 'Select Era')}
                      </button>
                    </div>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700/60">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${row.barColor}`}
                      style={{ width: `${row.masteryPct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <footer className="p-4 border-t border-slate-700 bg-slate-900/50 flex items-center justify-between gap-3 flex-shrink-0">
          {progress.totalGamesPlayed > 0 || progress.totalAnswered > 0 ? (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-300 font-medium">
                  {t('Reset all local stats?', 'Reset all local stats?')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  {t('Confirm', 'Confirm')}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t('Cancel', 'Cancel')}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t('Reset Progress', 'Reset Progress')}</span>
              </button>
            )
          ) : (
            <span className="text-xs text-slate-500">
              {t('Complete a game to start building mastery.', 'Complete a game to start building mastery.')}
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm rounded-lg transition-colors shadow-md cursor-pointer"
          >
            {t('Close')}
          </button>
        </footer>
      </div>
    </div>
  );
};

export default ProgressModal;
