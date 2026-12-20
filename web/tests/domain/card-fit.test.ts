import { describe, expect, it } from 'vitest';
import { balancedColumns, bestCardWidth, bestGroupedCardWidth } from '../../src/domain/card-fit';

const NO_FRAME = () => ({ width: 0, height: 0 });

describe('card fit', () => {
  it('fills the room with the best grid of single cards', () => {
    expect(bestCardWidth(1, { width: 400, height: 1000, gap: 0 }, 0.5, 1000)).toBe(400);
    expect(bestCardWidth(4, { width: 400, height: 100, gap: 0 }, 0.5, 1000)).toBe(100);
    expect(bestCardWidth(2, { width: 1000, height: 1000, gap: 0 }, 0.5, 300)).toBe(300);
  });

  it('balances the cards over the rows', () => {
    expect(balancedColumns(5, { width: 400, height: 1000, gap: 0 }, 100)).toBe(3);
    expect(balancedColumns(4, { width: 400, height: 1000, gap: 0 }, 100)).toBe(4);
  });
});

describe('grouped card fit', () => {
  it('keeps a group on one line when the height is short', () => {
    expect(bestGroupedCardWidth([3], { width: 300, height: 50, gap: 0 }, 0.5, 500, NO_FRAME)).toBe(100);
  });

  it('is limited by the height when groups stack', () => {
    expect(bestGroupedCardWidth([1, 1], { width: 100, height: 100, gap: 0 }, 0.5, 500, NO_FRAME)).toBe(100);
    expect(bestGroupedCardWidth([1, 1], { width: 100, height: 60, gap: 0 }, 0.5, 500, NO_FRAME)).toBe(60);
  });

  it('places groups side by side when they fit', () => {
    expect(bestGroupedCardWidth([1, 1], { width: 200, height: 50, gap: 0 }, 0.5, 500, NO_FRAME)).toBe(100);
  });

  it('leaves room for the frame of each group', () => {
    const frame = () => ({ width: 20, height: 10 });

    expect(bestGroupedCardWidth([2], { width: 220, height: 60, gap: 0 }, 0.5, 500, frame)).toBe(100);
    expect(bestGroupedCardWidth([1], { width: 1000, height: 60, gap: 0 }, 0.5, 500, frame)).toBe(100);
  });

  it('counts the gaps between cards and groups', () => {
    expect(bestGroupedCardWidth([2], { width: 210, height: 50, gap: 10 }, 0.5, 500, NO_FRAME)).toBe(100);
  });

  it('never goes over the largest width', () => {
    expect(bestGroupedCardWidth([1], { width: 1000, height: 1000, gap: 0 }, 0.5, 250, NO_FRAME)).toBe(250);
  });

  it('is zero when not even one card fits', () => {
    expect(bestGroupedCardWidth([1], { width: 10, height: 10, gap: 0 }, 0.5, 500, () => ({ width: 20, height: 0 }))).toBe(0);
  });
});
