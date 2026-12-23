import { describe, expect, it } from 'vitest';
import { SCENE_CUES, SCENE_LEAD_MS, SCENE_MS, SPECIAL_SCENES, isSpecial, sceneOf, sceneStartMs, type PhraseStarts } from '../../src/domain/special-numbers';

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

  it('gives every scene sounds that fit within it', () => {
    for (const scene of Object.values(SPECIAL_SCENES)) {
      const cues = SCENE_CUES[scene];
      expect(cues.length).toBeGreaterThan(0);
      cues.forEach((cue) => expect(cue.atMs).toBeGreaterThanOrEqual(0));
      cues.forEach((cue) => expect(cue.atMs).toBeLessThan(SCENE_MS));
    }
  });

  it('plays at most three quick quacks for the ducklings', () => {
    const quacks = SCENE_CUES['two-ducks'];
    expect(quacks.every((cue) => cue.effect === 'quack')).toBe(true);
    expect(quacks.length).toBeLessThanOrEqual(3);
  });

  it('plays the slot machine in order for the grandpa', () => {
    expect(SCENE_CUES.grandpa.map((cue) => cue.effect)).toEqual(['lever', 'reels-start', 'reels-stop', 'jackpot', 'coins']);
    const times = SCENE_CUES.grandpa.map((cue) => cue.atMs);
    expect(times).toEqual([...times].sort((a, b) => a - b));
  });
});
