import type { Figure } from '../lib/protocol/Figure';
import type { Callout } from './callouts';
import { TOTAL_BALLS } from './host-controls';

export type VoiceLanguage = 'es' | 'en';

export const SCENE_EFFECTS = [
  'smooch',
  'wolf-whistle',
  'quack',
  'sleigh-bells',
  'ho-ho-ho',
  'choir',
  'oh-la-la',
  'woo-hoo',
  'lever',
  'reels-start',
  'reels-stop',
  'jackpot',
  'coins',
] as const;

export type SceneEffect = (typeof SCENE_EFFECTS)[number];

export type Effect = 'drum' | 'roll' | 'pop' | 'fail' | 'line-won' | 'bingo-won' | 'drum-roll' | 'fanfare' | SceneEffect;

export const TRACKS = ['bossa-nova', 'mad-bossa', 'shop-theme', 'two-left-socks', 'elevator', 'electro-swing'] as const;

export type Track = (typeof TRACKS)[number];

export interface Mix {
  readonly voice: number;
  readonly effects: number;
  readonly music: number;
}

export type MixChannel = keyof Mix;

export const FULL_MIX: Mix = { voice: 1, effects: 1, music: 1 };

export function withLevel(mix: Mix, channel: MixChannel, level: number): Mix {
  return { ...mix, [channel]: Math.min(1, Math.max(0, level)) };
}

export function steppedTrack(from: Track | null, step: number): Track {
  const index = from === null ? (step > 0 ? -1 : 0) : TRACKS.indexOf(from);
  return TRACKS[(((index + step) % TRACKS.length) + TRACKS.length) % TRACKS.length]!;
}

export type Phrase =
  | { readonly kind: 'ball'; readonly number: number }
  | { readonly kind: 'claimed' | 'won' | 'rejected'; readonly figure: Figure };

export type Announcement =
  | { readonly kind: 'phrase'; readonly phrase: Phrase }
  | { readonly kind: 'effect'; readonly effect: Effect }
  /** The effect starts with the phrases and stays under them until they end. */
  | { readonly kind: 'backed'; readonly effect: Effect; readonly phrases: readonly Phrase[] };

const WON_EFFECT: Record<Figure, Effect> = { line: 'line-won', bingo: 'bingo-won' };

export function voiceClip(phrase: Phrase, language: VoiceLanguage): string {
  const name = phrase.kind === 'ball' ? `ball-${phrase.number}` : `${phrase.kind}-${phrase.figure}`;
  return `voice/${language}/${name}`;
}

export function effectClip(effect: Effect): string {
  return `effects/${effect}`;
}

export function trackClip(track: Track): string {
  return `music/${track}`;
}

/** The awards gala has a track of its own, outside the game music rotation. */
export const GALA_TRACK_CLIP = 'music/cabaret';

const EFFECTS: readonly Effect[] = ['drum', 'roll', 'pop', 'fail', 'line-won', 'bingo-won', 'drum-roll', 'fanfare', ...SCENE_EFFECTS];
const FIGURES: readonly Figure[] = ['line', 'bingo'];

export function everyAnnouncement(): Announcement[] {
  const balls = Array.from({ length: TOTAL_BALLS }, (_, index) => phrase({ kind: 'ball', number: index + 1 }));
  const outcomes = (['claimed', 'won', 'rejected'] as const).flatMap((kind) =>
    FIGURES.map((figure) => phrase({ kind, figure })),
  );
  return [...balls, ...outcomes, ...EFFECTS.map(effect)];
}

/** `waiting` holds the figures that already had a claim waiting, so a new claim of them is not announced again. */
export function announcements(callouts: readonly Callout[], waiting: ReadonlySet<Figure> = new Set()): Announcement[] {
  const claimed = new Set<Figure>(waiting);
  const rejected = new Set<Figure>();
  const result: Announcement[] = [];
  for (const callout of callouts) {
    switch (callout.kind) {
      case 'ball':
        result.push(phrase({ kind: 'ball', number: callout.number }));
        break;
      case 'claim':
        if (!claimed.has(callout.figure)) result.push(phrase({ kind: 'claimed', figure: callout.figure }));
        claimed.add(callout.figure);
        break;
      case 'won':
        result.push(backed(WON_EFFECT[callout.figure], [{ kind: 'won', figure: callout.figure }]));
        break;
      case 'rejected':
        rejected.add(callout.figure);
        break;
    }
  }
  if (rejected.size === 0) return result;
  const figures = FIGURES.filter((figure) => rejected.has(figure));
  return [...result, backed('fail', figures.map((figure) => ({ kind: 'rejected', figure })))];
}

function phrase(value: Phrase): Announcement {
  return { kind: 'phrase', phrase: value };
}

function backed(value: Effect, phrases: readonly Phrase[]): Announcement {
  return { kind: 'backed', effect: value, phrases };
}

function effect(value: Effect): Announcement {
  return { kind: 'effect', effect: value };
}
