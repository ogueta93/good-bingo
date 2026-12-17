import { describe, expect, it } from 'vitest';
import { columnOf, draftPaperCard, isRegistrable, type TypedRows } from '../../src/domain/paper-card';
import { PAPER_ROWS } from '../support/host-view';

function withRows(change: (rows: (number | null)[][]) => void): TypedRows {
  const rows = PAPER_ROWS.map((row) => [...row]);
  change(rows);
  return rows;
}

function kinds(rows: TypedRows) {
  return draftPaperCard(rows).problems.map((problem) => problem.kind);
}

describe('paper card draft', () => {
  it('places each typed number in its column', () => {
    const draft = draftPaperCard(PAPER_ROWS);
    expect(isRegistrable(draft)).toBe(true);
    expect(draft.layout).toEqual([
      [3, null, 25, null, 41, null, 60, null, 88],
      [7, 12, null, 33, null, 54, null, 72, null],
      [null, 19, 28, null, 47, null, 66, null, 90],
    ]);
  });

  it('accepts the numbers of a row in any order', () => {
    const shuffled = withRows((rows) => rows[0]?.reverse());
    expect(draftPaperCard(shuffled).layout).toEqual(draftPaperCard(PAPER_ROWS).layout);
  });

  it('puts 90 in the last column with the eighties', () => {
    expect(columnOf(80)).toBe(8);
    expect(columnOf(90)).toBe(8);
    expect(columnOf(9)).toBe(0);
  });

  it('reports a missing number by its cell', () => {
    const draft = draftPaperCard(withRows((rows) => ((rows[1] as (number | null)[])[2] = null)));
    expect(draft.problems).toEqual([{ kind: 'missing', cell: { row: 1, entry: 2 } }]);
    expect(isRegistrable(draft)).toBe(false);
  });

  it('reports numbers outside 1 to 90', () => {
    expect(kinds(withRows((rows) => ((rows[2] as (number | null)[])[0] = 95)))).toEqual(['outOfRange']);
    expect(kinds(withRows((rows) => ((rows[0] as (number | null)[])[0] = 0)))).toEqual(['outOfRange']);
  });

  it('reports a repeated number', () => {
    const draft = draftPaperCard(withRows((rows) => ((rows[1] as (number | null)[])[0] = 3)));
    expect(draft.problems).toContainEqual({ kind: 'repeated', cell: { row: 1, entry: 0 } });
  });

  it('reports two numbers of a row in one column', () => {
    const draft = draftPaperCard(withRows((rows) => ((rows[0] as (number | null)[])[1] = 5)));
    expect(draft.problems).toContainEqual({ kind: 'sameColumn', cell: { row: 0, entry: 1 } });
  });

  it('reports an empty column', () => {
    const rows: TypedRows = [
      [1, 11, 21, 31, 41],
      [2, 12, 22, 32, 42],
      [3, 13, 53, 63, 73],
    ];
    expect(draftPaperCard(rows).problems).toEqual([{ kind: 'emptyColumn', column: 8 }]);
  });

  it('reports a column that does not go up from top to bottom', () => {
    const rows: TypedRows = [
      [7, 25, 41, 60, 88],
      [3, 12, 33, 54, 72],
      [19, 28, 47, 66, 90],
    ];
    expect(draftPaperCard(rows).problems).toEqual([{ kind: 'columnNotAscending', column: 0 }]);
  });

  it('checks columns only once every cell is valid', () => {
    const rows = withRows((rows) => ((rows[0] as (number | null)[])[0] = null));
    expect(kinds(rows)).toEqual(['missing']);
  });
});
