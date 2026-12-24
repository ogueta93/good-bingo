import { flushSync } from 'svelte';
import { prefersReducedMotion } from './reduced-motion';

export function withViewTransition(change: () => void): void {
  const reducedMotion = prefersReducedMotion();
  if (typeof document.startViewTransition !== 'function' || reducedMotion) {
    change();
    return;
  }
  document.startViewTransition(() => flushSync(change));
}
