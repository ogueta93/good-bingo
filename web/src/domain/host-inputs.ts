export const MIN_AUTO_DRAW_SECONDS = 3;
export const MAX_AUTO_DRAW_SECONDS = 60;
export const MAX_NICKNAME_LENGTH = 20;
export const MAX_SERIES_PER_REQUEST = 100;

export interface PrizeSettings {
  readonly priceCents: number;
  readonly linePercentage: number;
  readonly bingoPercentage: number;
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

export function cleanNickname(nickname: string): string {
  return nickname.trim();
}

export function isValidNickname(nickname: string): boolean {
  const length = [...cleanNickname(nickname)].length;
  return length >= 1 && length <= MAX_NICKNAME_LENGTH;
}
