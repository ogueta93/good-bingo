import { untrack } from 'svelte';
import { SCENE_MS, isSpecial, sceneOf, sceneStartMs, type PhraseStarts, type SceneId } from '../../../domain/special-numbers';
import type { VoiceLanguage } from '../../../domain/sounds';
import { BALL_SHOWN_MS } from '../../../lib/protocol/ballTiming';
import phraseStarts from '../../../assets/sound/voice/phrase-starts.json';

export interface PlayingScene {
  readonly ball: number;
  readonly scene: SceneId;
}

/** The scene of the last special ball, shown while the voice says its phrase; a new ball ends it. */
export function specialScene(drawn: () => readonly number[], language: () => VoiceLanguage): { readonly current: PlayingScene | null } {
  let current = $state<PlayingScene | null>(null);
  const count = $derived(drawn().length);
  let previous = untrack(() => count);
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  $effect(() => {
    const oneNewBall = count === previous + 1;
    previous = count;
    current = null;
    const ball = untrack(drawn).at(-1);
    if (!oneNewBall || ball === undefined || !isSpecial(ball)) return;
    const scene = sceneOf(ball)!;
    const startMs = sceneStartMs(ball, untrack(language), reducedMotion ? 0 : BALL_SHOWN_MS, phraseStarts as PhraseStarts);
    const timers = [
      setTimeout(() => (current = { ball, scene }), startMs),
      setTimeout(() => (current = null), startMs + SCENE_MS),
    ];
    return () => timers.forEach(clearTimeout);
  });

  return {
    get current() {
      return current;
    },
  };
}
