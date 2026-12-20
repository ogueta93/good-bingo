import type { Currency } from '../lib/protocol/Currency';

export const MIN_AUTO_DRAW_SECONDS = 3;
export const MAX_AUTO_DRAW_SECONDS = 60;
export const MAX_SERIES_PER_REQUEST = 100;
export const CARDS_PER_SERIES = 6;
export const DEFAULT_SERIES = 17;

export interface PrizeSettings {
  readonly priceCents: number;
  readonly linePercentage: number;
  readonly bingoPercentage: number;
  readonly currency: Currency;
  readonly rounding: boolean;
}

export function isPercentage(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 100;
}

export function exceedsPool(settings: Pick<PrizeSettings, 'linePercentage' | 'bingoPercentage'>): boolean {
  return settings.linePercentage + settings.bingoPercentage > 100;
}

export function hostSharePercentage(settings: Pick<PrizeSettings, 'linePercentage' | 'bingoPercentage'>): number {
  return Math.max(0, 100 - settings.linePercentage - settings.bingoPercentage);
}

export const DEFAULT_LINE_PERCENTAGE = 20;
export const DEFAULT_HOST_PERCENTAGE = 0;

export interface PrizeSplit {
  readonly linePercentage: number;
  readonly hostPercentage: number;
}

export function splitOf(settings: Pick<PrizeSettings, 'linePercentage' | 'bingoPercentage'>): PrizeSplit {
  return { linePercentage: settings.linePercentage, hostPercentage: hostSharePercentage(settings) };
}

export function splitExceedsPool(split: PrizeSplit): boolean {
  return split.linePercentage + split.hostPercentage > 100;
}

export function bingoPercentageOf(split: PrizeSplit): number {
  return Math.max(0, 100 - split.linePercentage - split.hostPercentage);
}

export function areValidSettings(settings: PrizeSettings): boolean {
  return (
    Number.isInteger(settings.priceCents) &&
    settings.priceCents > 0 &&
    isPercentage(settings.linePercentage) &&
    isPercentage(settings.bingoPercentage) &&
    !exceedsPool(settings)
  );
}

export function isValidAutoDrawInterval(seconds: number): boolean {
  return Number.isInteger(seconds) && seconds >= MIN_AUTO_DRAW_SECONDS && seconds <= MAX_AUTO_DRAW_SECONDS;
}

export function isValidSeriesCount(count: number): boolean {
  return Number.isInteger(count) && count >= 1 && count <= MAX_SERIES_PER_REQUEST;
}
