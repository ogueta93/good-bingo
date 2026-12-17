import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ErrorCode } from '../../src/lib/protocol/ErrorCode';
import { failureMessage } from '../../src/ui/i18n/errors';
import { formatAmount, formatMoney, formatPercent, parseAmount } from '../../src/ui/i18n/format';
import { baseLocale, getLocale, localStorageKey, locales, setLocale } from '../../src/paraglide/runtime';
import errorCodeSource from '../../src/lib/protocol/ErrorCode.ts?raw';
import es from '../../messages/es.json';
import en from '../../messages/en.json';

function preferLanguages(languages: string[]): void {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);
}

describe('locale selection', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('uses the language chosen on this device first', () => {
    preferLanguages(['es-ES']);
    localStorage.setItem(localStorageKey, 'en');
    expect(getLocale()).toBe('en');
  });

  it('otherwise follows the browser languages', () => {
    preferLanguages(['en-GB', 'es']);
    expect(getLocale()).toBe('en');
  });

  it('falls back to Spanish', () => {
    preferLanguages(['fr-FR', 'de']);
    expect(baseLocale).toBe('es');
    expect(getLocale()).toBe('es');
  });

  it('offers Spanish and English', () => {
    expect([...locales]).toEqual(['es', 'en']);
  });
});

describe('messages', () => {
  it('exist in both languages with the same keys', () => {
    const keys = (messages: Record<string, unknown>) => Object.keys(messages).filter((key) => key !== '$schema').sort();
    expect(keys(en)).toEqual(keys(es));
  });

  it('describe every server error and connection failures', () => {
    setLocale('en', { reload: false });
    const codes = [...errorCodeSource.matchAll(/"([a-z_]+)"/g)].map(([, code]) => code as ErrorCode);
    expect(codes.length).toBeGreaterThan(40);
    for (const code of codes) {
      expect(failureMessage({ kind: 'server', code })).toBe((en as Record<string, unknown>)[`error_${code}`]);
    }
    expect(failureMessage({ kind: 'connection' })).toBe(en.error_connection);
  });
});

describe('number formatting', () => {
  it('formats money in each language', () => {
    expect(formatMoney(150, 'es')).toBe('1,50 €');
    expect(formatMoney(150, 'en')).toBe('€1.50');
    expect(formatMoney(123456, 'es')).toBe('1234,56 €');
  });

  it('formats percentages and amounts', () => {
    expect(formatPercent(70, 'es')).toBe('70 %');
    expect(formatPercent(70, 'en')).toBe('70%');
    expect(formatAmount(100, 'es')).toBe('1,00');
    expect(formatAmount(100, 'en')).toBe('1.00');
  });

  it('reads amounts written with a comma or a dot', () => {
    expect(parseAmount('1,5')).toBe(150);
    expect(parseAmount(' 2.25 € ')).toBe(225);
    expect(parseAmount('3')).toBe(300);
    expect(parseAmount('1.234')).toBeNull();
    expect(parseAmount('-1')).toBeNull();
    expect(parseAmount('')).toBeNull();
  });
});
