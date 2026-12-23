import type { DisplaySound } from '../../../application/display-sound';
import { BALL_SHOWN_MS } from '../../../lib/protocol/ballTiming';
import { BALL_LEAVES_DRUM_MS } from '../shared/revealed-balls.svelte';

/** Plays the drum, the rolling ball and the pop in step with the draw animation of a single new ball. */
export function drawSounds(drawnCount: () => number, sound: DisplaySound): void {
  let previous = drawnCount();

  $effect(() => {
    const count = drawnCount();
    const oneNewBall = count === previous + 1;
    previous = count;
    if (!oneNewBall) return;
    if (prefersReducedMotion()) {
      sound.effect('pop');
      return;
    }
    sound.effect('drum');
    const timers = [
      setTimeout(() => sound.effect('roll'), BALL_LEAVES_DRUM_MS),
      setTimeout(() => sound.effect('pop'), BALL_SHOWN_MS),
    ];
    return () => timers.forEach(clearTimeout);
  });
}

export function ballCallDelayMs(): number {
  return prefersReducedMotion() ? 0 : BALL_SHOWN_MS;
}

function prefersReducedMotion(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
