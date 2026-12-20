import type { Currency } from '../../lib/protocol/Currency';

export const CURRENCIES: readonly Currency[] = ['eur', 'usd', 'gbp'];

export const CURRENCY_CODES: Record<Currency, string> = { eur: 'EUR', usd: 'USD', gbp: 'GBP' };

export const CURRENCY_SYMBOLS: Record<Currency, string> = { eur: '€', usd: '$', gbp: '£' };

let current = $state<Currency>('eur');

export const sessionCurrency = {
  get current(): Currency {
    return current;
  },
  set(next: Currency): void {
    current = next;
  },
};
