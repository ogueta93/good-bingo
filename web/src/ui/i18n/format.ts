export function formatMoney(cents: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' }).format(cents / 100);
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
  const cleaned = text.replace(/[\s€]/g, '');
  if (!/^\d+([.,]\d{1,2})?$/.test(cleaned)) {
    return null;
  }
  return Math.round(Number(cleaned.replace(',', '.')) * 100);
}
