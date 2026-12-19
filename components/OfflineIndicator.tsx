import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useTranslation } from 'react-i18next';
import { WifiOff } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useTranslation();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[90] flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-xl border border-amber-300"
    >
      <WifiOff className="w-4 h-4 flex-shrink-0" />
      <span>{t('Offline Mode — Cached game data is ready.', 'Offline Mode — Cached game data is ready.')}</span>
    </div>
  );
};

export default OfflineIndicator;
