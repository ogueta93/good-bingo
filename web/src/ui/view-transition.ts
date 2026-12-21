import { flushSync } from 'svelte';

export function withViewTransition(change: () => void): void {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (typeof document.startViewTransition !== 'function' || reducedMotion) {
    change();
    return;
  }
  document.startViewTransition(() => flushSync(change));
}
