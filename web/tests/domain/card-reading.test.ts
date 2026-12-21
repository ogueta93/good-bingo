import { describe, expect, it } from 'vitest';
import { CERTAIN_CONFIDENCE, proposeRows, type CellReading } from '../../src/domain/card-reading';

const BLANK: CellReading = { kind: 'blank' };
const UNREADABLE: CellReading = { kind: 'unreadable' };

function read(value: number, confidence = 95): CellReading {
  return { kind: 'number', value, confidence };
}

function row(cells: Record<number, CellReading>): CellReading[] {
  return Array.from({ length: 9 }, (_, column) => cells[column] ?? BLANK);
}

describe('scan proposal', () => {
  it('proposes the numbers of each row from left to right', () => {
    const proposal = proposeRows([row({ 0: read(3), 2: read(25), 4: read(41), 6: read(60), 8: read(88) })]);

    expect(proposal.rows).toEqual([[3, 25, 41, 60, 88]]);
    expect(proposal.doubtful.size).toBe(0);
  });

  it('keeps a number read in the wrong column but marks it doubtful', () => {
    const proposal = proposeRows([row({ 0: read(3), 1: read(45) })]);

    expect(proposal.rows).toEqual([[3, 45, null, null, null]]);
    expect([...proposal.doubtful]).toEqual([1]);
  });

  it('marks numbers read with low confidence as doubtful', () => {
    const proposal = proposeRows([row({ 0: read(3), 1: read(12, CERTAIN_CONFIDENCE - 1) })]);

    expect([...proposal.doubtful]).toEqual([1]);
  });

  it('counts doubtful positions across rows', () => {
    const proposal = proposeRows([row({ 0: read(3) }), row({ 1: read(12, 10) })]);

    expect([...proposal.doubtful]).toEqual([5]);
  });

  it('keeps the five most trustworthy numbers of a crowded row', () => {
    const proposal = proposeRows([
      row({
        0: read(3, 80),
        1: read(12, 90),
        2: read(25, 40),
        3: read(33, 99),
        4: read(41, 85),
        5: read(54, 75),
        6: read(7, 99),
      }),
    ]);

    expect(proposal.rows).toEqual([[3, 12, 33, 41, 54]]);
    expect(proposal.doubtful.size).toBe(0);
  });

  it('ignores blank, unreadable and impossible cells', () => {
    const proposal = proposeRows([row({ 0: UNREADABLE, 1: read(0), 2: read(25), 8: read(91) })]);

    expect(proposal.rows).toEqual([[25, null, null, null, null]]);
  });
});
