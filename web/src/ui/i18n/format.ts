import type { Currency } from '../../lib/protocol/Currency';
import { CURRENCY_CODES, sessionCurrency } from './currency.svelte';

export function formatMoney(cents: number, locale: string, currency: Currency = sessionCurrency.current): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: CURRENCY_CODES[currency] }).format(cents / 100);
}

export function formatPercent(percent: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(
    percent / 100,
  );
}

export function formatAmount(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(
    cents / 100,
  );
}

export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[\s€$£]/g, '');
  if (!/^\d+([.,]\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  return Math.round(Number(cleaned.replace(',', '.')) * 100);
}

export function formatNames(names: readonly string[], locale: string): string {
  const unbroken = names.map((name) => name.replaceAll(' ', '\u00a0'));
  return new Intl.ListFormat(locale, { type: 'conjunction' }).format(unbroken);
}
