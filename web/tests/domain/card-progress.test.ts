import { describe, expect, it } from 'vitest';
import { progressFigure, rankByProgress, toGo } from '../../src/domain/card-progress';
import { DIGITAL_ROWS, PAPER_ROWS, hostView, layoutOf } from '../support/host-view';

const layout = layoutOf(DIGITAL_ROWS);

function card(id: number, marks: number[], rows = DIGITAL_ROWS) {
  return { id, layout: rows === DIGITAL_ROWS ? layout : layoutOf(rows), marks };
}

describe('card progress', () => {
  it('follows the line while it is open, then bingo', () => {
    expect(progressFigure(hostView({ game: { lineOpen: true } }))).toBe('line');
    expect(progressFigure(hostView({ game: { lineOpen: false } }))).toBe('bingo');
  });

  it('counts the marks missing for the closest line', () => {
    expect(toGo(card(1, []), 'line')).toBe(5);
    expect(toGo(card(1, [5, 16, 37]), 'line')).toBe(2);
    expect(toGo(card(1, [5, 16, 37, 63, 85]), 'line')).toBe(0);
  });

  it('counts the marks missing for the bingo', () => {
    expect(toGo(card(1, []), 'bingo')).toBe(15);
    expect(toGo(card(1, [1, 5, 9]), 'bingo')).toBe(12);
  });

  it('ranks cards by the marks they still need, then by id', () => {
    const far = card(3, []);
    const close = card(4, [5, 16, 37, 63]);
    const tied = card(2, [1, 14, 22]);
    const alsoTied = card(1, [9, 29, 48], DIGITAL_ROWS);

    expect(rankByProgress([far, tied, close, alsoTied], 'line').map(({ id }) => id)).toEqual([4, 1, 2, 3]);
  });

  it('ranks cards by their marks for the bingo', () => {
    const spread = card(1, [1, 5, 9, 14, 16]);
    const line = card(2, [5, 16, 37, 63]);
    const paper = card(3, [], PAPER_ROWS);

    expect(rankByProgress([paper, line, spread], 'bingo').map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(rankByProgress([paper, line, spread], 'line').map(({ id }) => id)).toEqual([2, 1, 3]);
  });

  it('does not reorder the given cards', () => {
    const cards = [card(2, []), card(1, [1])];
    rankByProgress(cards, 'line');
    expect(cards.map(({ id }) => id)).toEqual([2, 1]);
  });
});
