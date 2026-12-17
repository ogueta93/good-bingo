export const ROWS = 3;
export const COLUMNS = 9;
export const NUMBERS_PER_ROW = 5;

export type Layout = (number | null)[][];

export interface CellPosition {
  readonly row: number;
  readonly entry: number;
}

export type CardProblem =
  | { readonly kind: 'missing'; readonly cell: CellPosition }
  | { readonly kind: 'outOfRange'; readonly cell: CellPosition }
  | { readonly kind: 'repeated'; readonly cell: CellPosition }
  | { readonly kind: 'sameColumn'; readonly cell: CellPosition }
  | { readonly kind: 'emptyColumn'; readonly column: number }
  | { readonly kind: 'columnNotAscending'; readonly column: number };

export interface PaperCardDraft {
  readonly layout: Layout;
  readonly problems: readonly CardProblem[];
}

export type TypedRows = readonly (readonly (number | null)[])[];

export function columnOf(number: number): number {
  return Math.min(Math.floor(number / 10), COLUMNS - 1);
}

export function isBallNumber(number: number): boolean {
  return Number.isInteger(number) && number >= 1 && number <= 90;
}

export function emptyRows(): (number | null)[][] {
  return Array.from({ length: ROWS }, () => Array<number | null>(NUMBERS_PER_ROW).fill(null));
}

export function draftPaperCard(rows: TypedRows): PaperCardDraft {
  const layout: Layout = Array.from({ length: ROWS }, () => Array<number | null>(COLUMNS).fill(null));
  const problems: CardProblem[] = [];
  const seen = new Set<number>();

  rows.forEach((entries, row) => {
    entries.forEach((number, entry) => {
      const cell = { row, entry };
      if (number === null) {
        problems.push({ kind: 'missing', cell });
        return;
      }
      if (!isBallNumber(number)) {
        problems.push({ kind: 'outOfRange', cell });
        return;
      }
      if (seen.has(number)) {
        problems.push({ kind: 'repeated', cell });
        return;
      }
      seen.add(number);
      const column = columnOf(number);
      const layoutRow = layout[row];
      if (layoutRow === undefined || layoutRow[column] !== null) {
        problems.push({ kind: 'sameColumn', cell });
        return;
      }
      layoutRow[column] = number;
    });
  });

  if (problems.length === 0) {
    problems.push(...columnProblems(layout));
  }
  return { layout, problems };
}

export function isRegistrable(draft: PaperCardDraft): boolean {
  return draft.problems.length === 0;
}

function columnProblems(layout: Layout): CardProblem[] {
  const problems: CardProblem[] = [];
  for (let column = 0; column < COLUMNS; column++) {
    const numbers = layout.map((row) => row[column]).filter((number): number is number => number != null);
    if (numbers.length === 0) {
      problems.push({ kind: 'emptyColumn', column });
    } else if (numbers.some((number, index) => index > 0 && number <= (numbers[index - 1] ?? 0))) {
      problems.push({ kind: 'columnNotAscending', column });
    }
  }
  return problems;
}
