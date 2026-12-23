import type { VoiceLanguage } from './sounds';

export const SPECIAL_SCENES = {
  15: 'pretty-girl',
  22: 'two-ducks',
  25: 'christmas',
  33: 'ascension',
  69: 'either-way-up',
  88: 'two-ladies',
  90: 'grandpa',
} as const;

export type SpecialNumber = keyof typeof SPECIAL_SCENES;

export type SceneId = (typeof SPECIAL_SCENES)[SpecialNumber];

export const SCENE_MS = 3000;

/** The scene starts a little before the phrase, so it is already on screen when the phrase is heard. */
export const SCENE_LEAD_MS = 400;

/** When the voice starts the phrase in each special ball clip, per language. */
export type PhraseStarts = Readonly<Record<VoiceLanguage, Readonly<Partial<Record<string, number>>>>>;

export function isSpecial(ball: number): ball is SpecialNumber {
  return ball in SPECIAL_SCENES;
}

export function sceneOf(ball: number): SceneId | null {
  return isSpecial(ball) ? SPECIAL_SCENES[ball] : null;
}

/** Milliseconds from the draw until the scene starts: the ball reaches the board, then the voice gets close to the phrase. */
export function sceneStartMs(ball: SpecialNumber, language: VoiceLanguage, ballShownMs: number, starts: PhraseStarts): number {
  return ballShownMs + Math.max(0, (starts[language][String(ball)] ?? 0) - SCENE_LEAD_MS);
}
