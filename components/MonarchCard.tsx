
import React, { useRef, useState, useEffect } from 'react';
import { Monarch } from '../types';
import HouseIcon from './HouseIcon';
import CoatOfArms from './CoatOfArms';
import { useTranslation } from 'react-i18next';

interface MonarchCardProps {
  monarch: Monarch;
  showReign: boolean;
  isAdmin?: boolean;
  compact?: boolean;
  size?: 'compact' | 'medium' | 'default';
  onPortraitUpload?: (monarchId: number, newImageUrl: string) => void;
  stagedPortraitUrl?: string;
  onCoatOfArmsUpload?: (monarchId: number, newImageUrl: string) => void;
  stagedCoatOfArmsUrl?: string;
}

const getHouseStyles = (house: string): { badge: string; cardHover: string; } => {
  const housePeriodMap: { [key: string]: string } = {
    'Wessex': 'Anglo-Saxon & Danish',
    'Denmark': 'Anglo-Saxon & Danish',
    'Normandy': 'Norman & Plantagenet',
    'Blois': 'Norman & Plantagenet',
    'Plantagenet': 'Norman & Plantagenet',
    'Lancaster': 'Norman & Plantagenet',
    'York': 'Norman & Plantagenet',
    'Tudor': 'Tudor',
    'Stuart': 'Stuart',
    'Hanover': 'Hanover & Windsor',
    'Saxe-Coburg and Gotha': 'Hanover & Windsor',
    'Windsor': 'Hanover & Windsor',
  };

  const period = housePeriodMap[house];

  switch (period) {
    case 'Anglo-Saxon & Danish': return { badge: 'bg-amber-500/10 text-amber-300', cardHover: 'hover:border-amber-500/50' };
    case 'Norman & Plantagenet': return { badge: 'bg-red-500/10 text-red-300', cardHover: 'hover:border-red-500/50' };
    case 'Tudor':      return { badge: 'bg-green-500/10 text-green-300', cardHover: 'hover:border-green-500/50' };
    case 'Stuart':     return { badge: 'bg-sky-500/10 text-sky-300', cardHover: 'hover:border-sky-500/50' };
    case 'Hanover & Windsor': return { badge: 'bg-purple-500/10 text-purple-300', cardHover: 'hover:border-purple-500/50' };
    default:            return { badge: 'bg-slate-700 text-slate-300', cardHover: 'hover:border-slate-600' };
  }
};

const MonarchCard: React.FC<MonarchCardProps> = ({ monarch, showReign, isAdmin, compact, size, onPortraitUpload, stagedPortraitUrl, onCoatOfArmsUpload, stagedCoatOfArmsUrl }) => {
  const { t } = useTranslation();
  const resolvedSize: 'compact' | 'medium' | 'default' = size ?? (compact ? 'compact' : 'default');
  const isCompact = resolvedSize === 'compact';
  const isMedium = resolvedSize === 'medium';
  const portraitFileInputRef = useRef<HTMLInputElement>(null);
  const displayImageUrl = stagedPortraitUrl || monarch?.imageUrl;
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    setPortraitFailed(false);
  }, [displayImageUrl]);

  // Guard against missing monarch data (placed after all React Hooks)
  if (!monarch) {
    return null;
  }

  const handleUploadClick = () => {
    portraitFileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && onPortraitUpload && monarch) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const result = e.target?.result;
        if (typeof result === 'string') {
          onPortraitUpload(monarch.id, result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCoatOfArmsUpload = (imageUrl: string) => {
    if (onCoatOfArmsUpload) {
      onCoatOfArmsUpload(monarch.id, imageUrl);
    }
  };

  const { name, title, house, reignStart, reignEnd } = monarch;
  const styles = getHouseStyles(house);
  const fallbackCoatUrl = stagedCoatOfArmsUrl || monarch.coatOfArmsUrl;
  
  const reignEndDisplay = reignEnd ?? t('Present');
  let durationDisplay: string;

  if (reignEnd) {
    if (reignEnd === reignStart) {
      durationDisplay = t('(less than a year)');
    } else {
      const duration = reignEnd - reignStart;
      durationDisplay = duration === 1 ? t("({{duration}} year)", { duration }) : t("({{duration}} years)", { duration });
    }
  } else {
    const currentYear = new Date().getFullYear();
    const duration = currentYear - reignStart;
    durationDisplay = duration === 1 ? t("({{duration}} year and counting)", { duration }) : t("({{duration}} years and counting)", { duration });
  }
  
  return (
    <div
      className={`bg-slate-800 rounded-2xl shadow-2xl border border-slate-700 flex flex-col items-center w-full transform transition-all duration-300 hover:scale-[1.02] ${styles.cardHover} ${
        isCompact
          ? 'p-2 sm:p-2.5 max-w-[165px] sm:max-w-[180px]'
          : isMedium
          ? 'p-2 sm:p-2.5 max-w-[156px] sm:max-w-[172px]'
          : 'p-6 max-w-sm hover:scale-105'
      }`}
    >
      {/* Ornate Frame for the Portrait */}
      <div
        className={`bg-gradient-to-br from-gray-700 via-gray-800 to-black rounded-lg shadow-lg w-full ${
          isCompact ? 'p-1 mb-1.5' : isMedium ? 'p-1 mb-1.5' : 'p-2 mb-4'
        }`}
      >
        <div 
          className={`relative w-full ${isMedium ? 'aspect-[4/5]' : 'aspect-[3/4]'} rounded-md overflow-hidden bg-slate-900 flex items-center justify-center group shadow-inner`}
        >
          {displayImageUrl && !portraitFailed ? (
            <img 
              src={displayImageUrl} 
              alt={`Portrait of ${name}`} 
              className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setPortraitFailed(true)}
              key={displayImageUrl}
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-3 text-center w-full h-full bg-gradient-to-b from-slate-800/80 to-slate-900">
              {fallbackCoatUrl ? (
                <img
                  src={fallbackCoatUrl}
                  alt={t("Royal Coat of Arms")}
                  className={`${isCompact ? 'w-12 h-12' : isMedium ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-20 h-20'} object-contain opacity-80`}
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className={isCompact ? 'text-2xl' : isMedium ? 'text-2xl sm:text-3xl' : 'text-4xl'} aria-hidden="true">👑</span>
              )}
              <span className="text-slate-400 text-[11px] sm:text-xs">{t("Portrait not available")}</span>
            </div>
          )}
          {stagedPortraitUrl && (
            <div className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-1 rounded-full shadow-lg pointer-events-none">
              {t("PENDING")}
            </div>
          )}
          {isAdmin && (
            <>
              <div
                className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center cursor-pointer"
                onClick={(e) => { e.stopPropagation(); handleUploadClick(); }}
                role="button"
                aria-label={t("Change Portrait")}
              >
                <div className="text-center text-white p-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  <p className="mt-2 font-semibold">{t("Change Portrait")}</p>
                </div>
              </div>
              <input
                type="file"
                ref={portraitFileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*"
              />
            </>
          )}
        </div>
      </div>
      <div 
        className="text-center w-full"
      >
        <h2
          className={`font-bold text-center text-white pointer-events-none ${
            isCompact
              ? 'text-base sm:text-lg truncate px-1'
              : isMedium
              ? 'text-base sm:text-lg leading-tight truncate px-1'
              : 'text-3xl sm:text-4xl'
          }`}
        >
          {t(name)}
        </h2>
        <p
          className={`text-slate-400 pointer-events-none truncate ${
            isCompact
              ? 'text-[11px] sm:text-xs mt-0.5'
              : isMedium
              ? 'text-[11px] sm:text-xs mt-0.5'
              : 'text-lg sm:text-xl mt-2'
          }`}
        >
          {t(title)}
        </p>
        <div
          className={`font-semibold rounded-full inline-flex items-center ${styles.badge} pointer-events-none ${
            isCompact
              ? 'text-[11px] mt-1 px-2 py-0.5 gap-1'
              : isMedium
              ? 'text-[11px] mt-1 px-2 py-0.5 gap-1'
              : 'text-md mt-2 px-3 py-1 gap-2'
          }`}
        >
          <HouseIcon house={house} className={isCompact ? 'h-3 w-3' : isMedium ? 'h-3 w-3' : 'h-5 w-5'} />
          <span className="truncate">{t(`House of {{house}}`, { house: t(house) })}</span>
        </div>
      </div>
      
      {showReign && (
        <p className={`text-amber-300/80 font-mono text-center ${isCompact ? 'text-[11px] mt-0.5' : isMedium ? 'text-[11px] sm:text-xs mt-1' : 'text-md mt-2'}`}>
          {reignStart} – {reignEndDisplay} {durationDisplay}
        </p>
      )}

      <div
        className={`w-full border-t border-slate-700/50 flex justify-center ${
          isCompact ? 'mt-1.5 pt-1.5' : isMedium ? 'mt-1.5 pt-1.5' : 'mt-6 pt-6'
        }`}
      >
        <div className="flex items-center justify-center gap-1.5 sm:gap-3">
          <div
            className={`text-slate-400 animate-rise-up ${isCompact ? 'w-3 h-3' : isMedium ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-8 h-8'}`}
            aria-hidden="true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19.5v-15m0 0l-6.75 6.75M12 4.5l6.75 6.75" />
            </svg>
          </div>
          <CoatOfArms
              className={isCompact ? 'w-8 h-8 sm:w-10 sm:h-10' : isMedium ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-28 h-28'}
              isAdmin={isAdmin}
              imageUrl={stagedCoatOfArmsUrl || monarch.coatOfArmsUrl}
              onImageUpload={handleCoatOfArmsUpload}
          />
          <div
            className={`text-slate-400 animate-rise-up ${isCompact ? 'w-3 h-3' : isMedium ? 'w-3 h-3 sm:w-3.5 sm:h-3.5' : 'w-8 h-8'}`}
            aria-hidden="true"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 19.5v-15m0 0l-6.75 6.75M12 4.5l6.75 6.75" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MonarchCard;
