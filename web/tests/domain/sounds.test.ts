import { describe, expect, it } from 'vitest';
import type { Callout } from '../../src/domain/callouts';
import {
  FULL_MIX,
  GALA_TRACK_CLIP,
  SCENE_EFFECTS,
  TRACKS,
  announcements,
  effectClip,
  everyAnnouncement,
  steppedTrack,
  trackClip,
  voiceClip,
  withLevel,
} from '../../src/domain/sounds';

const ball = (number: number): Callout => ({ kind: 'ball', number });
const claim = (nickname: string, figure: 'line' | 'bingo'): Callout => ({ kind: 'claim', nickname, figure });
const rejected = (nickname: string, figure: 'line' | 'bingo'): Callout => ({ kind: 'rejected', nickname, figure });
const won = (figure: 'line' | 'bingo', ...nicknames: string[]): Callout => ({ kind: 'won', figure, nicknames });

describe('sound clips', () => {
  it('names voice clips by language, ball and phrase', () => {
    expect(voiceClip({ kind: 'ball', number: 22 }, 'es')).toBe('voice/es/ball-22');
    expect(voiceClip({ kind: 'ball', number: 88 }, 'en')).toBe('voice/en/ball-88');
    expect(voiceClip({ kind: 'claimed', figure: 'line' }, 'es')).toBe('voice/es/claimed-line');
    expect(voiceClip({ kind: 'won', figure: 'bingo' }, 'en')).toBe('voice/en/won-bingo');
    expect(voiceClip({ kind: 'rejected', figure: 'bingo' }, 'es')).toBe('voice/es/rejected-bingo');
  });

  it('names effect and music clips', () => {
    expect(effectClip('bingo-won')).toBe('effects/bingo-won');
    expect(trackClip('elevator')).toBe('music/elevator');
  });

  it('lists every ball, outcome phrase and effect to preload', () => {
    const all = everyAnnouncement();
    expect(all.filter((item) => item.kind === 'phrase' && item.phrase.kind === 'ball')).toHaveLength(90);
    expect(all.filter((item) => item.kind === 'phrase' && item.phrase.kind !== 'ball')).toHaveLength(6);
    expect(all.flatMap((item) => (item.kind === 'effect' ? [item.effect] : []))).toEqual([
      'drum',
      'roll',
      'pop',
      'fail',
      'line-won',
      'bingo-won',
      'drum-roll',
      'fanfare',
      ...SCENE_EFFECTS,
    ]);
  });

  it('keeps the gala track out of the game music rotation', () => {
    expect(TRACKS.map(trackClip)).not.toContain(GALA_TRACK_CLIP);
  });
});

describe('announcements', () => {
  it('calls a ball', () => {
    expect(announcements([ball(15)])).toEqual([{ kind: 'phrase', phrase: { kind: 'ball', number: 15 } }]);
  });

  it('announces a claim once, without names', () => {
    expect(announcements([claim('Ana', 'line')])).toEqual([{ kind: 'phrase', phrase: { kind: 'claimed', figure: 'line' } }]);
  });

  it('announces simultaneous claims of a figure once, and each figure once', () => {
    expect(announcements([claim('Ana', 'line'), claim('Leo', 'line'), claim('Eva', 'bingo')])).toEqual([
      { kind: 'phrase', phrase: { kind: 'claimed', figure: 'line' } },
      { kind: 'phrase', phrase: { kind: 'claimed', figure: 'bingo' } },
    ]);
  });

  it('does not announce a claim while another of that figure was already waiting', () => {
    expect(announcements([claim('Leo', 'line')], new Set(['line']))).toEqual([]);
    expect(announcements([claim('Leo', 'bingo')], new Set(['line']))).toHaveLength(1);
  });

  it('backs a win with its celebration effect', () => {
    expect(announcements([won('line', 'Ana')])).toEqual([
      { kind: 'backed', effect: 'line-won', phrases: [{ kind: 'won', figure: 'line' }] },
    ]);
    expect(announcements([won('bingo', 'Ana', 'Leo')])).toEqual([
      { kind: 'backed', effect: 'bingo-won', phrases: [{ kind: 'won', figure: 'bingo' }] },
    ]);
  });

  it('backs every rejection with a single fail effect when nobody wins', () => {
    expect(announcements([rejected('Ana', 'bingo'), rejected('Leo', 'line'), rejected('Eva', 'bingo')])).toEqual([
      {
        kind: 'backed',
        effect: 'fail',
        phrases: [
          { kind: 'rejected', figure: 'line' },
          { kind: 'rejected', figure: 'bingo' },
        ],
      },
    ]);
  });

  it('keeps the win first when a rejection comes with it', () => {
    const items = announcements([rejected('Leo', 'line'), won('line', 'Ana')]);
    expect(items.map((item) => item.kind === 'backed' && item.effect)).toEqual(['line-won', 'fail']);
  });
});

describe('music and mix', () => {
  it('steps through the tracks and wraps around', () => {
    expect(steppedTrack(TRACKS[0], 1)).toBe(TRACKS[1]);
    expect(steppedTrack(TRACKS.at(-1)!, 1)).toBe(TRACKS[0]);
    expect(steppedTrack(TRACKS[0], -1)).toBe(TRACKS.at(-1));
  });

  it('starts from the first or the last track when none was playing', () => {
    expect(steppedTrack(null, 1)).toBe(TRACKS[0]);
    expect(steppedTrack(null, -1)).toBe(TRACKS.at(-1));
  });

  it('keeps each level between silent and full', () => {
    expect(withLevel(FULL_MIX, 'music', 0.4)).toEqual({ voice: 1, effects: 1, music: 0.4 });
    expect(withLevel(FULL_MIX, 'voice', -1).voice).toBe(0);
    expect(withLevel(FULL_MIX, 'effects', 3).effects).toBe(1);
  });
});
