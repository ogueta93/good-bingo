import type { DisplaySound } from '../../../application/display-sound';
import { SCENE_CUES } from '../../../domain/special-numbers';
import type { PlayingScene } from './special-scene.svelte';

/** Plays the effects of a special number scene in step with its animation; they stop when the scene ends. */
export function sceneSounds(playing: () => PlayingScene | null, sound: DisplaySound): void {
  $effect(() => {
    const scene = playing();
    if (!scene) return;
    const timers = SCENE_CUES[scene.scene].map((cue) => setTimeout(() => sound.effect(cue.effect), cue.atMs));
    return () => timers.forEach(clearTimeout);
  });
}
