import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Monarch, GameMode, EraFilter, RoundLength, GameOptions, PlayerProgress } from '../types';
import { HISTORICAL_PERIODS, getEraGameplayConfig } from '../constants';
import { filterMonarchsByEra } from '../services/gameService';
import { useTranslation } from 'react-i18next';
import { RotateCw, Volume2, VolumeX, Trophy, Sparkles, BarChart3, Clock, Target } from 'lucide-react';
import PWAInstallButton from './PWAInstallButton';

const UKFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <clipPath id="s">
      <path d="M0,0 v30 h60 v-30 z"/>
    </clipPath>
    <clipPath id="t">
      <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/>
    </clipPath>
    <g clipPath="url(#s)">
      <path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4"/>
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
    </g>
  </svg>
);

const FranceFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="3" height="2" fill="#ED2939"/>
    <rect width="2" height="2" fill="#fff"/>
    <rect width="1" height="2" fill="#002395"/>
  </svg>
);

const JapanFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="900" height="600" fill="#fff"/>
    <circle cx="450" cy="300" r="180" fill="#bc002d"/>
  </svg>
);

const IndiaFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 225 150" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="225" height="150" fill="#f93"/>
    <rect width="225" height="100" y="50" fill="#fff"/>
    <rect width="225" height="50" y="100" fill="#128807"/>
    <circle cx="112.5" cy="75" r="20" fill="#000088"/>
    <circle cx="112.5" cy="75" r="17.5" fill="#fff"/>
    <circle cx="112.5" cy="75" r="3.5" fill="#000088"/>
    <g id="d">
      <g id="c">
        <g id="b">
          <g id="a">
            <polygon points="112.5,55 111,71.5 112.5,71.5" fill="#000088"/>
            <polygon points="112.5,55 114,71.5 112.5,71.5" fill="#000088"/>
          </g>
          <use href="#a" transform="rotate(15 112.5 75)"/>
        </g>
        <use href="#b" transform="rotate(30 112.5 75)"/>
      </g>
      <use href="#c" transform="rotate(60 112.5 75)"/>
    </g>
    <use href="#d" transform="rotate(120 112.5 75)"/>
    <use href="#d" transform="rotate(-120 112.5 75)"/>
  </svg>
);

const SpainFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="3" height="2" fill="#c60b1e"/>
    <rect width="3" height="1" y="0.5" fill="#ffc400"/>
  </svg>
);

const UAEFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 6 3" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="6" height="3" fill="#fff"/>
    <rect width="6" height="1" fill="#00732f"/>
    <rect width="6" height="1" y="2" fill="#000"/>
    <rect width="1.5" height="3" fill="#ff0000"/>
  </svg>
);

const ChinaFlag = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" className="w-5 h-3.5 rounded-sm shadow-sm object-cover">
    <rect width="30" height="20" fill="#ee1c25"/>
    <g fill="#ffce00" transform="translate(5,5) scale(3)">
      <polygon points="0,-1 0.588,0.809 -0.951,-0.309 0.951,-0.309 -0.588,0.809"/>
    </g>
    <g fill="#ffce00" transform="translate(10,2) rotate(23) scale(1)">
      <polygon points="0,-1 0.588,0.809 -0.951,-0.309 0.951,-0.309 -0.588,0.809"/>
    </g>
    <g fill="#ffce00" transform="translate(12,4) rotate(46) scale(1)">
      <polygon points="0,-1 0.588,0.809 -0.951,-0.309 0.951,-0.309 -0.588,0.809"/>
    </g>
    <g fill="#ffce00" transform="translate(12,7) rotate(70) scale(1)">
      <polygon points="0,-1 0.588,0.809 -0.951,-0.309 0.951,-0.309 -0.588,0.809"/>
    </g>
    <g fill="#ffce00" transform="translate(10,9) rotate(93) scale(1)">
      <polygon points="0,-1 0.588,0.809 -0.951,-0.309 0.951,-0.309 -0.588,0.809"/>
    </g>
  </svg>
);

interface StartScreenProps {
  onStart: (mode: GameMode, options?: GameOptions) => void;
  monarchs: Monarch[];
  progress: PlayerProgress;
  selectedEra: EraFilter;
  onSelectEra: (era: EraFilter) => void;
  selectedRoundLength: RoundLength;
  onSelectRoundLength: (length: RoundLength) => void;
  onShowInstructions: () => void;
  onOpenProgress: () => void;
  onReview: () => void;
  onPrivacy: () => void;
  onTerms: () => void;
  onShowHallOfFame: () => void;
  onShowFamilyTree: () => void;
}

const StartScreen: React.FC<StartScreenProps> = ({
  onStart,
  monarchs,
  progress,
  selectedEra,
  onSelectEra,
  selectedRoundLength,
  onSelectRoundLength,
  onShowInstructions,
  onOpenProgress,
  onReview,
  onPrivacy,
  onTerms,
  onShowHallOfFame,
  onShowFamilyTree,
}) => {
  const { t, i18n } = useTranslation();
  const [isLangOpen, setIsLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const eraCount = useMemo(() => filterMonarchsByEra(monarchs, selectedEra).length, [monarchs, selectedEra]);
  const eraConfig = useMemo(() => getEraGameplayConfig(selectedEra), [selectedEra]);

  const totalMastered = progress.eraMastery?.all?.masteredMonarchIds?.length ?? 0;
  const overallAccuracy =
    progress.totalAnswered > 0 ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100) : 0;

  const hasAnyPersonalBest =
    progress.personalBests.fact.gamesPlayed > 0 ||
    progress.personalBests.year.gamesPlayed > 0 ||
    progress.personalBests.monarch.gamesPlayed > 0;

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    let interactionListenersAttached = false;
    const removeInteractionListeners = () => {
      if (!interactionListenersAttached) return;
      interactionListenersAttached = false;
      window.removeEventListener('click', handleFirstInteraction);
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };

    const handleFirstInteraction = () => {
      removeInteractionListeners();
      if (audioRef.current) {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    };

    audio.volume = 0.35;
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.log("Autoplay waiting for user gesture:", err);
          setIsPlaying(false);
          interactionListenersAttached = true;
          window.addEventListener('click', handleFirstInteraction);
          window.addEventListener('keydown', handleFirstInteraction);
          window.addEventListener('touchstart', handleFirstInteraction);
        });
    }

    return () => {
      removeInteractionListeners();
      audio.pause();
      audio.currentTime = 0;
    };
  }, []);

  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play()
        .then(() => setIsPlaying(true))
        .catch((e) => console.error("Error playing audio:", e));
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(event.target as Node)) {
        setIsLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const languages = [
    { code: 'en', label: 'English', icon: <UKFlag /> },
    { code: 'zh', label: '中文', icon: <ChinaFlag /> },
    { code: 'hi', label: 'हिन्दी', icon: <IndiaFlag /> },
    { code: 'es', label: 'Español', icon: <SpainFlag /> },
    { code: 'ar', label: 'العربية', icon: <UAEFlag /> },
    { code: 'fr', label: 'Français', icon: <FranceFlag /> },
    { code: 'ja', label: '日本語', icon: <JapanFlag /> }
  ];

  const currentLang = languages.find(l => l.code === i18n.language) || languages[0];

  const handleLanguageChange = (code: string) => {
    i18n.changeLanguage(code);
    setIsLangOpen(false);
  };

  // Evenly sample up to 16 iconic portraits for the blurred ambient carousel (keeps initial network & DOM light)
  const carouselPortraits = useMemo(() => {
    const available = monarchs
      .map(monarch => ({
        id: monarch.id,
        name: monarch.name,
        url: monarch.imageUrl,
      }))
      .filter((p): p is { id: number; name: string; url: string } => Boolean(p.url));

    const maxSample = 16;
    if (available.length <= maxSample) return available;
    const step = available.length / maxSample;
    return Array.from({ length: maxSample }, (_, i) => available[Math.floor(i * step)]);
  }, [monarchs]);

  // Calculate a dynamic duration to keep the scroll speed consistent
  const animationDuration = Math.max(40, carouselPortraits.length * 5);

  const dailyMonarchIndex = useMemo(() => {
    const daysSinceEpoch = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return monarchs.length > 0 ? daysSinceEpoch % monarchs.length : 0;
  }, [monarchs.length]);
  
  const [currentFactIndex, setCurrentFactIndex] = useState<number>(dailyMonarchIndex);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setCurrentFactIndex(dailyMonarchIndex);
  }, [dailyMonarchIndex]);

  const handleRefreshFact = () => {
    if (monarchs.length <= 1) return;
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 500);

    let nextIndex = Math.floor(Math.random() * monarchs.length);
    if (nextIndex === currentFactIndex) {
      nextIndex = (currentFactIndex + 1) % monarchs.length;
    }
    setCurrentFactIndex(nextIndex);
  };

  const dailyFactMonarch = monarchs[currentFactIndex] || monarchs[0];

  return (
    <div className="w-full min-h-screen flex flex-col items-center justify-center relative overflow-x-hidden py-16">
      {/* Background Portrait Carousel */}
      <div className="fixed inset-0 flex items-center opacity-20 scale-110 blur-sm pointer-events-none" aria-hidden="true">
        <div
          className="flex-shrink-0 flex items-center animate-carousel-scroll will-change-transform"
          style={{ animation: `scroll ${animationDuration}s linear infinite` }}
        >
          {/* Render the sampled portraits twice for a seamless infinite loop */}
          {[...carouselPortraits, ...carouselPortraits].map((portrait, index) => (
            <div key={`${portrait.id}-${index}`} className="w-48 h-64 md:w-64 md:h-80 flex-shrink-0 mx-2">
              <img
                src={portrait.url}
                alt=""
                className="w-full h-full object-cover rounded-lg shadow-lg"
                loading="lazy"
                decoding="async"
                fetchPriority="low"
                referrerPolicy="no-referrer"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Background Audio: Handel - Sarabande HWV 437 */}
      <audio
        ref={audioRef}
        src="/handel-sarabande.mp3"
        loop
        preload="metadata"
      />

      {/* Background Music Toggle */}
      <div className="absolute top-4 left-4 z-50">
        <button
          onClick={toggleAudio}
          className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md border backdrop-blur-md transition-all cursor-pointer ${
            isPlaying
              ? 'bg-amber-950/70 border-amber-500/40 text-amber-300 hover:bg-amber-900/80 shadow-md'
              : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
          }`}
          title={isPlaying ? t("Pause Music: Handel - Sarabande HWV 437", "Pause Music: Handel - Sarabande HWV 437") : t("Play Music: Handel - Sarabande HWV 437", "Play Music: Handel - Sarabande HWV 437")}
          aria-label={isPlaying ? "Mute background music" : "Play background music"}
        >
          {isPlaying ? (
            <Volume2 className="w-4 h-4 text-amber-400 animate-pulse" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span className="hidden sm:inline">Handel: Sarabande</span>
          <span className="text-[10px] uppercase font-bold tracking-wider px-1 py-0.5 rounded bg-black/40">
            {isPlaying ? t("Playing", "Playing") : t("Muted", "Muted")}
          </span>
        </button>
      </div>

      {/* Top-Right Controls: PWA Install + Language Selector */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
        <PWAInstallButton />
        <div className="relative" ref={langRef}>
          <button 
            onClick={() => setIsLangOpen(!isLangOpen)}
            className="flex items-center gap-2 bg-slate-800 text-white border border-slate-600 rounded-md px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 hover:bg-slate-700 transition-colors"
          >
            {currentLang.icon}
            <span>{currentLang.label}</span>
            <svg className={`w-4 h-4 transition-transform ${isLangOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
          </button>
          
          {isLangOpen && (
            <div className="absolute right-0 mt-1 w-full min-w-[120px] bg-slate-800 border border-slate-600 rounded-md shadow-lg overflow-hidden">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-slate-700 transition-colors ${i18n.language === lang.code ? 'bg-slate-700/50' : ''}`}
                >
                  {lang.icon}
                  <span>{lang.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="z-10 flex flex-col items-center gap-4 w-full max-w-2xl px-4">
        {/* Main Content Card */}
        <div className="relative text-center p-4 sm:p-6 bg-slate-800/80 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-700 w-full max-w-lg mx-auto">
          <h1 className="text-3xl md:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500 mb-2 animate-fade-in-up">
            {t("UK Monarchs Timeline")}
          </h1>
          <p className="text-sm md:text-base text-slate-300 mb-4 animate-fade-in-up animation-delay-200">
            {t("How well do you know your British monarchs?")}<br />
            {t("Choose your challenge to begin!")}
          </p>
          {/* Era & Round Length Selector */}
          <div className="mt-3 mb-4 pb-4 border-b border-slate-700/70 space-y-2.5 text-left animate-fade-in-up animation-delay-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="era-select" className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {t("Era", "Era")} ({eraCount})
                </label>
                <select
                  id="era-select"
                  value={selectedEra}
                  onChange={(e) => onSelectEra(e.target.value as EraFilter)}
                  className="w-full bg-slate-900/80 border border-slate-600 rounded-lg px-2.5 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                >
                  <option value="all">{t("All Eras", "All Eras")} ({monarchs.length})</option>
                  {HISTORICAL_PERIODS.map((period) => {
                    const count = filterMonarchsByEra(monarchs, period.name as EraFilter).length;
                    return (
                      <option key={period.name} value={period.name}>
                        {t(period.name)} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div>
                <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {t("Rounds", "Rounds")}
                </span>
                <div className="grid grid-cols-4 gap-1 bg-slate-900/80 p-1 rounded-lg border border-slate-700">
                  {([5, 10, 20, 'endless'] as RoundLength[]).map((len) => (
                    <button
                      key={String(len)}
                      type="button"
                      onClick={() => onSelectRoundLength(len)}
                      className={`py-1 text-xs font-bold rounded-md transition-all cursor-pointer ${
                        selectedRoundLength === len
                          ? 'bg-blue-600 text-white shadow-sm'
                          : 'text-slate-400 hover:text-white hover:bg-slate-800'
                      }`}
                      title={len === 'endless' ? t('Endless', 'Endless') : `${len} ${t('Rounds', 'Rounds')}`}
                    >
                      {len === 'endless' ? '∞' : len}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Adaptive Era Rules Readout */}
            <div
              data-testid="era-rules-summary"
              className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-700/70 text-[11px] text-slate-300"
            >
              <span className="font-semibold text-blue-300">
                {eraConfig.displayRange}
              </span>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-300">
                <span className="inline-flex items-center gap-1" title={t("Seconds per round", "Seconds per round")}>
                  <Clock className="w-3 h-3 text-amber-400" />
                  {eraConfig.roundDuration}s
                </span>
                <span className="inline-flex items-center gap-1" title={t("Year guess tolerance", "Year guess tolerance")}>
                  <Target className="w-3 h-3 text-emerald-400" />
                  &plusmn;{eraConfig.yearTolerance} {t("yrs", "yrs")}
                </span>
                {selectedEra !== 'all' && (
                  <span className="text-purple-300 font-medium">
                    {t("Era-scoped choices", "Era-scoped choices")}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div
            dir="ltr"
            className="grid grid-cols-2 gap-3 sm:gap-6 items-start animate-fade-in-up animation-delay-400"
          >
            {/* Column 1: Info & Review (Left) */}
            <div className="flex flex-col gap-3 w-full">
              <h2 dir="auto" className="text-lg font-bold text-yellow-400 mb-1 border-b border-slate-600 pb-1 text-center">{t("Learn")}</h2>
              <button
                dir="auto"
                onClick={onShowInstructions}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-yellow-400 text-black font-bold rounded-lg hover:bg-yellow-500 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-md focus:outline-none focus:ring-4 focus:ring-yellow-400/50 flex items-center justify-center text-center leading-tight"
                aria-label="Show game instructions"
              >
                {t("How to Play")}
              </button>
              <button
                dir="auto"
                onClick={onReview}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-yellow-400 text-black font-bold rounded-lg hover:bg-yellow-500 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-md focus:outline-none focus:ring-4 focus:ring-yellow-400/50 flex items-center justify-center text-center leading-tight"
                aria-label="Review all monarchs"
              >
                {t("Review Monarchs")}
              </button>
              <button
                dir="auto"
                onClick={onShowFamilyTree}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-yellow-400 text-black font-bold rounded-lg hover:bg-yellow-500 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-yellow-400/50 flex items-center justify-center text-center leading-tight"
              >
                {t("Family Tree")}
              </button>
            </div>

            {/* Column 2: Game Modes (Right) */}
            <div className="flex flex-col gap-3 w-full">
              <h2 dir="auto" className="text-lg font-bold text-blue-400 mb-1 border-b border-slate-600 pb-1 text-center">{t("Play")}</h2>
              <button
                dir="auto"
                onClick={() => onStart('fact', { era: selectedEra, roundLength: selectedRoundLength })}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/50 flex items-center justify-center text-center leading-tight"
              >
                {t("Guess the Monarch")}
              </button>
              <button
                dir="auto"
                onClick={() => onStart('year', { era: selectedEra, roundLength: selectedRoundLength })}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/50 flex items-center justify-center text-center leading-tight"
              >
                {t("Guess the Year")}
              </button>
              <button
                dir="auto"
                onClick={() => onStart('monarch', { era: selectedEra, roundLength: selectedRoundLength })}
                className="w-full min-h-[2.5rem] px-2.5 sm:px-4 py-2 text-xs sm:text-sm bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transform hover:scale-105 transition-all duration-300 ease-in-out shadow-lg focus:outline-none focus:ring-4 focus:ring-blue-500/50 flex items-center justify-center text-center leading-tight"
              >
                {t("Guess the Successor")}
              </button>
            </div>
          </div>

          {/* Your Progress Panel Trigger & Quick Stats */}
          <div className="mt-4 pt-4 border-t border-slate-700/70 space-y-3">
            <button
              type="button"
              onClick={onOpenProgress}
              className="w-full px-4 py-2.5 rounded-xl border bg-gradient-to-r from-blue-500/15 via-indigo-500/15 to-purple-600/20 border-blue-500/35 hover:border-blue-400/70 text-slate-100 hover:scale-[1.01] transition-all flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 text-left">
                <BarChart3 className="w-5 h-5 text-blue-400 flex-shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-white flex items-center gap-2">
                    <span>{t("Your Progress", "Your Progress")}</span>
                    {progress.totalGamesPlayed > 0 && (
                      <span className="text-[11px] font-mono text-emerald-300">
                        {totalMastered}/{monarchs.length} {t("mastered", "mastered")}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-300 truncate">
                    {progress.totalGamesPlayed > 0
                      ? `${progress.totalGamesPlayed} ${progress.totalGamesPlayed === 1 ? t("game", "game") : t("games", "games")} • ${overallAccuracy}% ${t("accuracy", "accuracy")} • ${t("Best Streak", "Best Streak")}: ${progress.bestAnswerStreak}`
                      : t("Track personal bests, answer streaks & era mastery", "Track personal bests, answer streaks & era mastery")}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-blue-300 flex-shrink-0">
                {t("View", "View")} &rarr;
              </span>
            </button>

            {(hasAnyPersonalBest || progress.bestAnswerStreak > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-slate-300 bg-slate-900/50 rounded-lg px-3 py-2 border border-slate-700/60">
                {progress.bestAnswerStreak > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    {t("Best Streak", "Best Streak")}: {progress.bestAnswerStreak}
                  </span>
                )}
                {(['fact', 'year', 'monarch'] as GameMode[]).map((mode) => {
                  const best = progress.personalBests[mode];
                  if (best.gamesPlayed === 0) return null;
                  const shortName =
                    mode === 'fact'
                      ? t('Monarch', 'Monarch')
                      : mode === 'year'
                      ? t('Year', 'Year')
                      : t('Successor', 'Successor');
                  return (
                    <span key={mode} className="inline-flex items-center gap-1 text-slate-300">
                      <Trophy className="w-3 h-3 text-blue-400" />
                      <span>{shortName}:</span>
                      <strong className="text-white">{best.bestScore}/{best.bestTotal}</strong>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
          
          <div className="mt-5 flex justify-center animate-fade-in-up animation-delay-500">
            <button 
              onClick={onShowHallOfFame}
              className="flex items-center gap-2 transition-transform duration-200 ease-in-out hover:scale-105 text-white hover:text-slate-200 font-bold"
              title="Hall of Fame"
              aria-label="View Hall of Fame"
            >
              <span>{t("Hall of Fame")} &rarr;</span>
              <span className="text-2xl drop-shadow-md" role="img" aria-label="Gold Medal">🥇</span>
            </button>
          </div>
        </div>

        {/* Daily Historical Fact Banner */}
        {dailyFactMonarch && (
          <div className="relative w-full max-w-lg mx-auto p-4 bg-slate-800/90 backdrop-blur-md rounded-xl border border-amber-500/30 shadow-2xl animate-fade-in-up animation-delay-600">
            <div className="flex items-start gap-3.5">
              <div className="text-3xl pt-0.5 drop-shadow-md flex-shrink-0">👑</div>
              <div className="text-left flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <h3 className="text-amber-400 text-xs font-bold uppercase tracking-wider">
                    {t("Daily Historical Fact")}
                  </h3>
                  <button
                    type="button"
                    onClick={handleRefreshFact}
                    title={t("Refresh")}
                    aria-label={t("Refresh")}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:text-amber-300 bg-slate-750/70 hover:bg-slate-700 active:scale-95 rounded-lg border border-slate-700 hover:border-amber-500/40 transition-all shadow-sm cursor-pointer"
                  >
                    <RotateCw className={`w-3 h-3 transition-transform duration-500 ${isRefreshing ? 'animate-spin text-amber-400' : ''}`} />
                    <span>{t("Refresh")}</span>
                  </button>
                </div>
                <p className="text-slate-200 text-sm italic leading-relaxed">
                  "{t(dailyFactMonarch.context)}"
                </p>
                <p className="text-slate-400 text-xs font-semibold mt-2 text-right">
                  — {t(dailyFactMonarch.name)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Footer Links */}
        <div className="mt-2 flex justify-center items-center gap-4 text-xs text-slate-500 font-medium animate-fade-in-up animation-delay-600 z-20 px-4 flex-wrap">
          <button onClick={onPrivacy} className="hover:text-slate-300 transition-colors hover:underline">{t("Privacy Policy")}</button>
          <span>&bull;</span>
          <button onClick={onTerms} className="hover:text-slate-300 transition-colors hover:underline">{t("Terms of Service")}</button>
          <span>&bull;</span>
          <div className="flex items-center gap-2">
            <a 
              href="mailto:historicaltimelines4@gmail.com?subject=UK%20Monarchs%20Timeline&body=BODY" 
              className="hover:text-slate-300 transition-colors hover:underline"
            >
              {t("Feedback")}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StartScreen;