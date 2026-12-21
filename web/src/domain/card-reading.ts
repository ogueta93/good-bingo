import { columnOf, isBallNumber, NUMBERS_PER_ROW } from './paper-card';

export type CellReading =
  | { readonly kind: 'blank' }
  | { readonly kind: 'number'; readonly value: number; readonly confidence: number }
  | { readonly kind: 'unreadable' };

export interface ScanProposal {
  readonly rows: readonly (readonly (number | null)[])[];
  /** Positions in the paper card form, `row * NUMBERS_PER_ROW + entry`. */
  readonly doubtful: ReadonlySet<number>;
}

export const CERTAIN_CONFIDENCE = 70;

interface Candidate {
  readonly value: number;
  readonly column: number;
  readonly confidence: number;
  readonly fits: boolean;
}

export function proposeRows(readings: readonly (readonly CellReading[])[]): ScanProposal {
  const doubtful = new Set<number>();
  const rows = readings.map((cells, row) => {
    const chosen = candidatesOf(cells)
      .sort((left, right) => Number(right.fits) - Number(left.fits) || right.confidence - left.confidence)
      .slice(0, NUMBERS_PER_ROW)
      .sort((left, right) => left.column - right.column);
    chosen.forEach((candidate, entry) => {
      if (!candidate.fits || candidate.confidence < CERTAIN_CONFIDENCE) {
        doubtful.add(row * NUMBERS_PER_ROW + entry);
      }
    });
    return Array.from({ length: NUMBERS_PER_ROW }, (_, entry) => chosen[entry]?.value ?? null);
  });
  return { rows, doubtful };
}

function candidatesOf(cells: readonly CellReading[]): Candidate[] {
  return cells.flatMap((cell, column) =>
    cell.kind === 'number' && isBallNumber(cell.value)
      ? [{ value: cell.value, column, confidence: cell.confidence, fits: columnOf(cell.value) === column }]
      : [],
  );
}
