import { storedChoice } from './stored-choice.svelte';

export type CardView = 'carousel' | 'list' | 'compact';
export type CardOrder = 'progress' | 'fixed';
export type StageView = 'drum' | 'board' | 'standings';

const STAGE_SIZES = ['hidden', 'small', 'large'] as const;
export type StageSize = (typeof STAGE_SIZES)[number];

export const cardView = storedChoice<CardView>('good-bingo.card-view', ['carousel', 'list', 'compact'], 'carousel');
export const cardOrder = storedChoice<CardOrder>('good-bingo.card-order', ['progress', 'fixed'], 'fixed');
export const cardRanking = $state<{ ids: readonly number[] }>({ ids: [] });
export const stageView = storedChoice<StageView>('good-bingo.stage-view', ['drum', 'board', 'standings'], 'drum');
export const stageSize = storedChoice<StageSize>('good-bingo.stage-size', STAGE_SIZES, 'large');

export function resizedStage(size: StageSize, step: -1 | 1): StageSize {
  const index = Math.min(STAGE_SIZES.length - 1, Math.max(0, STAGE_SIZES.indexOf(size) + step));
  return STAGE_SIZES[index]!;
}
