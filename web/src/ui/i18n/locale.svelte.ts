import {
  baseLocale,
  extractLocaleFromNavigator,
  getLocale,
  locales,
  setLocale,
  type Locale,
} from '../../paraglide/runtime';

export type LocaleChoice = Locale | 'auto';

const CHOICE_KEY = 'good-bingo.locale-choice';

function readChoice(): LocaleChoice {
  try {
    const stored = globalThis.localStorage?.getItem(CHOICE_KEY);
    return locales.includes(stored as Locale) ? (stored as Locale) : 'auto';
  } catch {
    return 'auto';
  }
}

function saveChoice(next: LocaleChoice): void {
  try {
    globalThis.localStorage?.setItem(CHOICE_KEY, next);
  } catch {
    return;
  }
}

function resolve(next: LocaleChoice): Locale {
  return next === 'auto' ? (extractLocaleFromNavigator() ?? baseLocale) : next;
}

function apply(next: LocaleChoice): Locale {
  const resolved = resolve(next);
  if (getLocale() !== resolved) setLocale(resolved, { reload: false });
  if (typeof document !== 'undefined') document.documentElement.lang = resolved;
  return resolved;
}

let choice = $state<LocaleChoice>(readChoice());
let current = $state<Locale>(apply(readChoice()));

export const locale = {
  get current(): Locale {
    return current;
  },
  get choice(): LocaleChoice {
    return choice;
  },
  all: locales,
  change(next: LocaleChoice): void {
    saveChoice(next);
    choice = next;
    current = apply(next);
  },
};

export type { Locale };
