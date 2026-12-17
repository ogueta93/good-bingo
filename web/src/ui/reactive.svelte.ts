import { createSubscriber } from 'svelte/reactivity';
import type { Observable } from '../application/observable';

export interface Reactive<T> {
  readonly current: T;
}

export function reactive<T>(source: Observable<T>): Reactive<T> {
  const track = createSubscriber((update) => source.subscribe(() => update()));
  return {
    get current() {
      track();
      return source.current;
    },
  };
}
