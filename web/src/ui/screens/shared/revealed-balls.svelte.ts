import { untrack } from 'svelte';
import { BALL_SHOWN_MS } from '../../../lib/protocol/ballTiming';

export const BALL_LEAVES_DRUM_MS = 1650;

export function revealedBalls(
  drawn: () => readonly number[],
  delayMs = BALL_SHOWN_MS,
): { readonly current: readonly number[] } {
  let current = $state<readonly number[]>(drawn());
  let timer: ReturnType<typeof setTimeout> | undefined;
  let scheduledCount: number | null = null;
  const reducedMotion =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function reveal(next: readonly number[]) {
    clearTimeout(timer);
    scheduledCount = null;
    current = next;
  }

  $effect(() => {
    const next = drawn();
    untrack(() => {
      const grew = next.length > current.length && current.every((number, index) => next[index] === number);
      if (!grew || reducedMotion) {
        reveal(next);
        return;
      }
      if (scheduledCount === next.length) return;
      clearTimeout(timer);
      scheduledCount = next.length;
      timer = setTimeout(() => reveal(drawn()), delayMs);
    });
  });

  $effect(() => () => clearTimeout(timer));

  return {
    get current() {
      return current;
    },
  };
}
