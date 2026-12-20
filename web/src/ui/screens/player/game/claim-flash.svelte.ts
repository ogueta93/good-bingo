import { SvelteSet } from 'svelte/reactivity';

const SHOWN_MS = 8000;

const seen = new Set<string>();
const showing = new SvelteSet<string>();

export function markSeen(keys: readonly string[]): void {
  keys.forEach((key) => seen.add(key));
}

export function flash(keys: readonly string[]): void {
  for (const key of keys) {
    if (seen.has(key)) continue;
    seen.add(key);
    showing.add(key);
    setTimeout(() => showing.delete(key), SHOWN_MS);
  }
}

export function isShowing(key: string): boolean {
  return showing.has(key);
}
