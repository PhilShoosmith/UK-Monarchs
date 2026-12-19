import React, { useEffect } from 'react';
import { Monarch, AnyLastGuess } from '../types';
import { useTranslation } from 'react-i18next';

interface MonarchGuesserProps {
  options: Monarch[];
  onSubmit: (monarchId: number) => void;
  disabled: boolean;
  lastGuess: AnyLastGuess | null;
  disableShortcuts?: boolean;
}

const MonarchGuesser: React.FC<MonarchGuesserProps> = ({
  options,
  onSubmit,
  disabled,
  lastGuess,
  disableShortcuts = false,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    if (disabled || disableShortcuts) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < options.length) {
        e.preventDefault();
        onSubmit(options[idx].id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [options, onSubmit, disabled, disableShortcuts]);

  const getButtonClass = (monarchId: number) => {
    if (lastGuess?.type === 'fact') {
      const { isCorrect, guessedMonarchId, correctMonarchId } = lastGuess;
      if (monarchId === correctMonarchId) {
        // Always highlight the correct answer in green
        return 'bg-green-600 ring-2 ring-green-400 scale-105';
      }
      if (monarchId === guessedMonarchId && !isCorrect) {
        // Highlight the user's wrong answer in red
        return 'bg-red-600 ring-2 ring-red-400 scale-105';
      }
      // Fade out other non-selected options
      return 'opacity-50';
    }
    // Default interactive style
    return 'bg-slate-700 hover:bg-slate-600 focus:ring-2 focus:ring-blue-500';
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
      {options.map((monarch, index) => (
        <button
          key={monarch.id}
          onClick={() => onSubmit(monarch.id)}
          disabled={disabled}
          className={`relative px-4 py-3 text-white font-semibold rounded-lg transition-all duration-300 ease-in-out shadow-md disabled:cursor-not-allowed flex items-center justify-center gap-2 ${getButtonClass(monarch.id)}`}
          aria-label={t("Select {{name}}", { name: t(monarch.name) })}
        >
          <kbd className="hidden sm:inline-flex items-center justify-center w-5 h-5 text-[11px] font-mono rounded bg-slate-900/60 border border-slate-500/50 text-slate-300 flex-shrink-0">
            {index + 1}
          </kbd>
          <span>{t(monarch.name)}</span>
        </button>
      ))}
    </div>
  );
};

export default MonarchGuesser;
