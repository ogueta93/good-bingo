export interface StoredChoice<T extends string> {
  current: T;
}

export function storedChoice<T extends string>(key: string, values: readonly T[], fallback: T): StoredChoice<T> {
  return storedValue(key, (stored) => values.find((value) => value === stored) ?? fallback);
}

export function storedText(key: string): StoredChoice<string> {
  return storedValue(key, (stored) => stored ?? '');
}

function storedValue<T extends string>(key: string, parse: (stored: string | null) => T): StoredChoice<T> {
  let current = $state<T>(read());

  function read(): T {
    try {
      return parse(globalThis.localStorage?.getItem(key) ?? null);
    } catch {
      return parse(null);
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
