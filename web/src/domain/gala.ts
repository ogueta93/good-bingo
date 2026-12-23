import type { AwardView } from '../lib/protocol/AwardView';
import type { GalaView } from '../lib/protocol/GalaView';

export const GALA_INTRO_MS = 6000;
export const GALA_SCREEN_MS = 8000;
/** Suspense before an award's winners are revealed. */
export const GALA_REVEAL_MS = 2600;
export const GALA_TRANSITION_MS = 1400;
/** Where the drum roll's cymbal crash falls, so the roll starts late enough for the crash to land on the reveal. */
export const DRUM_ROLL_HIT_MS = 1550;
/** When each podium place is revealed, third place first; its suspense starts GALA_REVEAL_MS before. */
export const PODIUM_REVEALS_MS = [2600, 6400, 10200] as const;
export const NAMED_WINNERS = 3;

export type GalaStep = { readonly kind: 'intro' } | { readonly kind: 'award'; readonly award: AwardView } | { readonly kind: 'podium' };

export type GalaTransition = 'curtain' | 'iris' | 'marquee' | 'drop';

const TRANSITIONS: readonly GalaTransition[] = ['curtain', 'iris', 'marquee', 'drop'];

export function galaSteps(gala: GalaView): GalaStep[] {
  return [{ kind: 'intro' }, ...gala.awards.map((award) => ({ kind: 'award' as const, award })), { kind: 'podium' }];
}

export function stepDurationMs(step: GalaStep): number | null {
  if (step.kind === 'intro') return GALA_INTRO_MS;
  if (step.kind === 'award') return GALA_SCREEN_MS;
  return null;
}

/** Transitions rotate, so two changes in a row never look the same. */
export function transitionInto(stepIndex: number): GalaTransition {
  return TRANSITIONS[(stepIndex - 1 + TRANSITIONS.length) % TRANSITIONS.length]!;
}

export interface NamedWinners {
  readonly named: readonly number[];
  readonly more: number;
}

export function namedWinners(winners: readonly number[]): NamedWinners {
  return { named: winners.slice(0, NAMED_WINNERS), more: Math.max(0, winners.length - NAMED_WINNERS) };
}

/** Moments of the gala that the display sound follows. */
export type GalaCue = 'suspense' | 'reveal' | 'champion';
