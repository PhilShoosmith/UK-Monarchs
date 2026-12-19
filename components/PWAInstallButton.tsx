import React, { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useTranslation } from 'react-i18next';
import { Download, Share } from 'lucide-react';

export const PWAInstallButton: React.FC = () => {
  const { t } = useTranslation();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30 hover:text-white transition-all shadow-md cursor-pointer"
        aria-label={t('Install App', 'Install App')}
      >
        <Download className="w-4 h-4 text-amber-300" />
        <span className="hidden sm:inline">{t('Install App', 'Install App')}</span>
        <span className="sm:hidden">{t('Install', 'Install')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-500/30 hover:text-white transition-all shadow-md cursor-pointer"
          aria-label={t('Install App', 'Install App')}
        >
          <Share className="w-4 h-4 text-amber-300" />
          <span>{t('Install App', 'Install App')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in"
            onClick={() => setShowIOSGuide(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-slate-800 border border-slate-700 p-6 shadow-2xl text-left animate-scale-in"
              onClick={(e) => e.stopPropagation()}
            >
              <h3 id="ios-install-title" className="text-lg font-bold text-amber-300">
                {t('Install on iPhone / iPad', 'Install on iPhone / iPad')}
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-slate-300 list-decimal list-inside">
                <li>
                  {t('Tap the Share button in Safari.', 'Tap the Share button in Safari.')}
                </li>
                <li>
                  {t('Scroll down and tap Add to Home Screen.', 'Scroll down and tap Add to Home Screen.')}
                </li>
                <li>
                  {t('Tap Add to launch UK Monarchs Timeline like a native app.', 'Tap Add to launch UK Monarchs Timeline like a native app.')}
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-blue-600 py-2 text-sm font-bold text-white hover:bg-blue-700 transition-colors"
              >
                {t('Got it!')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export default PWAInstallButton;
