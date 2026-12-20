export interface StoredChoice<T extends string> {
  current: T;
}

export function storedChoice<T extends string>(key: string, values: readonly T[], fallback: T): StoredChoice<T> {
  let current = $state<T>(read());

  function read(): T {
    try {
      const stored = globalThis.localStorage?.getItem(key);
      return values.find((value) => value === stored) ?? fallback;
    } catch {
      return fallback;
    }
  }

  return {
    get current() {
      return current;
    },
    set current(next: T) {
      current = next;
      try {
        globalThis.localStorage?.setItem(key, next);
      } catch {
        return;
      }
    },
  };
}
