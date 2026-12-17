import type { Figure } from '../lib/protocol/Figure';
import type { Layout } from './paper-card';

function numbersOf(row: readonly (number | null)[]): number[] {
  return row.filter((number): number is number => number !== null);
}

export function isLineComplete(layout: Layout, drawn: readonly number[]): boolean {
  const balls = new Set(drawn);
  return layout.some((row) => numbersOf(row).every((number) => balls.has(number)));
}

export function isBingoComplete(layout: Layout, drawn: readonly number[]): boolean {
  const balls = new Set(drawn);
  return layout.every((row) => numbersOf(row).every((number) => balls.has(number)));
}

export function isFigureComplete(figure: Figure, layout: Layout, drawn: readonly number[]): boolean {
  return figure === 'line' ? isLineComplete(layout, drawn) : isBingoComplete(layout, drawn);
}
