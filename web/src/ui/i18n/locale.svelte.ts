import { getLocale, locales, setLocale, type Locale } from '../../paraglide/runtime';

let current = $state<Locale>(getLocale());

export const locale = {
  get current(): Locale {
    return current;
  },
  all: locales,
  change(next: Locale): void {
    setLocale(next, { reload: false });
    current = next;
    document.documentElement.lang = next;
  },
};

export type { Locale };
