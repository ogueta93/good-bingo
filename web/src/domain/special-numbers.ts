import type { SceneEffect, VoiceLanguage } from './sounds';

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

export interface SceneCue {
  readonly effect: SceneEffect;
  /** Milliseconds after the scene starts, in step with its animation. */
  readonly atMs: number;
}

export const SCENE_CUES: Readonly<Record<SceneId, readonly SceneCue[]>> = {
  'pretty-girl': [
    { effect: 'smooch', atMs: 300 },
    { effect: 'wolf-whistle', atMs: 1300 },
  ],
  'two-ducks': [500, 760, 1020].map((atMs) => ({ effect: 'quack', atMs })),
  christmas: [
    { effect: 'sleigh-bells', atMs: 0 },
    { effect: 'ho-ho-ho', atMs: 900 },
  ],
  ascension: [{ effect: 'choir', atMs: 200 }],
  'either-way-up': [{ effect: 'oh-la-la', atMs: 400 }],
  'two-ladies': [{ effect: 'woo-hoo', atMs: 500 }],
  grandpa: [
    { effect: 'lever', atMs: 0 },
    { effect: 'reels-start', atMs: 450 },
    { effect: 'reels-stop', atMs: 1250 },
    { effect: 'jackpot', atMs: 1300 },
    { effect: 'coins', atMs: 1400 },
  ],
};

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
