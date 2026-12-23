import { describe, expect, it } from 'vitest';
import { SCENE_LEAD_MS, isSpecial, sceneOf, sceneStartMs, type PhraseStarts } from '../../src/domain/special-numbers';

const STARTS: PhraseStarts = {
  es: { 22: 2330, 90: 300 },
  en: { 22: 1670 },
};

describe('special numbers', () => {
  it('knows the seven special numbers and their scenes', () => {
    const specials = Array.from({ length: 90 }, (_, index) => index + 1).filter(isSpecial);
    expect(specials).toEqual([15, 22, 25, 33, 69, 88, 90]);
    expect(specials.map(sceneOf)).toEqual(['pretty-girl', 'two-ducks', 'christmas', 'ascension', 'either-way-up', 'two-ladies', 'grandpa']);
  });

  it('has no scene for ordinary numbers', () => {
    expect(sceneOf(7)).toBeNull();
    expect(sceneOf(66)).toBeNull();
  });

  it('starts the scene a moment before the phrase in each language', () => {
    expect(sceneStartMs(22, 'es', 0, STARTS)).toBe(2330 - SCENE_LEAD_MS);
    expect(sceneStartMs(22, 'en', 0, STARTS)).toBe(1670 - SCENE_LEAD_MS);
  });

  it('waits for the ball to reach the board first', () => {
    expect(sceneStartMs(22, 'es', 2150, STARTS)).toBe(2150 + 2330 - SCENE_LEAD_MS);
  });

  it('never starts before the ball is shown', () => {
    expect(sceneStartMs(90, 'es', 2150, STARTS)).toBe(2150);
    expect(sceneStartMs(90, 'en', 2150, STARTS)).toBe(2150);
  });
});
