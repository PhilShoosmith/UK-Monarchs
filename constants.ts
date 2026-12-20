import type { EraFilter } from './types';

export const ROUNDS_PER_GAME = 10;
export const YEAR_TOLERANCE = 5; // Default tolerance for All Eras
export const TIMELINE_START_YEAR = 800;
export const TIMELINE_END_YEAR = 2030;
export const ROUND_DURATION_SECONDS = 30;

export const HISTORICAL_PERIODS = [
  { name: 'Anglo-Saxon & Danish', start: 802, end: 1066, color: 'bg-amber-900/50', textColor: 'text-amber-300', borderColor: 'border-amber-700', hoverBorder: 'hover:border-amber-700', timelineColor: 'bg-amber-600' },
  { name: 'Norman & Plantagenet', start: 1066, end: 1485, color: 'bg-red-900/50', textColor: 'text-red-300', borderColor: 'border-red-700', hoverBorder: 'hover:border-red-700', timelineColor: 'bg-red-600' },
  { name: 'Tudor', start: 1485, end: 1603, color: 'bg-green-900/50', textColor: 'text-green-300', borderColor: 'border-green-700', hoverBorder: 'hover:border-green-700', timelineColor: 'bg-green-600' },
  { name: 'Stuart', start: 1603, end: 1714, color: 'bg-sky-900/50', textColor: 'text-sky-300', borderColor: 'border-sky-700', hoverBorder: 'hover:border-sky-700', timelineColor: 'bg-sky-600' },
  { name: 'Hanover & Windsor', start: 1714, end: 2030, color: 'bg-purple-900/50', textColor: 'text-purple-300', borderColor: 'border-purple-700', hoverBorder: 'hover:border-purple-700', timelineColor: 'bg-purple-600' },
];

export interface EraGameplayConfig {
  era: EraFilter;
  startYear: number;
  endYear: number;
  displayRange: string;
  roundDuration: number;
  yearTolerance: number;
  tickStep: number;
}

export const ERA_GAMEPLAY_CONFIG: Record<EraFilter, EraGameplayConfig> = {
  all: {
    era: 'all',
    startYear: TIMELINE_START_YEAR,
    endYear: TIMELINE_END_YEAR,
    displayRange: '802–Present',
    roundDuration: ROUND_DURATION_SECONDS,
    yearTolerance: YEAR_TOLERANCE,
    tickStep: 100,
  },
  'Anglo-Saxon & Danish': {
    era: 'Anglo-Saxon & Danish',
    startYear: 800,
    endYear: 1070,
    displayRange: '802–1066',
    roundDuration: 25,
    yearTolerance: 4,
    tickStep: 50,
  },
  'Norman & Plantagenet': {
    era: 'Norman & Plantagenet',
    startYear: 1060,
    endYear: 1490,
    displayRange: '1066–1485',
    roundDuration: 25,
    yearTolerance: 4,
    tickStep: 50,
  },
  Tudor: {
    era: 'Tudor',
    startYear: 1480,
    endYear: 1610,
    displayRange: '1485–1603',
    roundDuration: 20,
    yearTolerance: 2,
    tickStep: 20,
  },
  Stuart: {
    era: 'Stuart',
    startYear: 1600,
    endYear: 1720,
    displayRange: '1603–1714',
    roundDuration: 20,
    yearTolerance: 2,
    tickStep: 20,
  },
  'Hanover & Windsor': {
    era: 'Hanover & Windsor',
    startYear: 1710,
    endYear: 2030,
    displayRange: '1714–Present',
    roundDuration: 25,
    yearTolerance: 3,
    tickStep: 50,
  },
};

export const getEraGameplayConfig = (era: EraFilter): EraGameplayConfig => {
  return ERA_GAMEPLAY_CONFIG[era] ?? ERA_GAMEPLAY_CONFIG.all;
};