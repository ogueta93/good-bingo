import { describe, expect, it } from 'vitest';
import {
  BACKING_RISE_MS,
  BACKING_VOLUME,
  DisplaySound,
  GALA_MUSIC_VOLUME,
  MUSIC_FADE_MS,
  MUSIC_VOLUME,
} from '../../src/application/display-sound';
import { TRACKS, type Announcement, type Phrase } from '../../src/domain/sounds';
import {
  FakeAudioPlayer,
  FakeSoundCatalog,
  FakeTimer,
  MemoryMixPreference,
  MemoryVoicePreference,
} from '../support/fakes';

const BALL_DELAY_MS = 2150;

const phrase = (value: Phrase): Announcement => ({ kind: 'phrase', phrase: value });
const ball = (number: number) => phrase({ kind: 'ball', number });
const claimed = phrase({ kind: 'claimed', figure: 'line' });
const lineWon: Announcement = { kind: 'backed', effect: 'line-won', phrases: [{ kind: 'won', figure: 'line' }] };

function setup({ player = new FakeAudioPlayer(), voiceOn = true, mix = new MemoryMixPreference(), random = 0, missing = [] as string[] } = {}) {
  const timer = new FakeTimer();
  const voice = new MemoryVoicePreference(voiceOn);
  const sound = new DisplaySound(player, new FakeSoundCatalog(missing), voice, mix, timer, () => random);
  return { sound, player, timer, voice, mix };
}

async function settle(): Promise<void> {
  for (let round = 0; round < 5; round += 1) await Promise.resolve();
}

describe('DisplaySound state', () => {
  it('starts in the state given by the device and the saved preference', () => {
    expect(setup({ player: new FakeAudioPlayer(false) }).sound.state.current).toBe('unavailable');
    expect(setup({ voiceOn: false }).sound.state.current).toBe('off');
    expect(setup({ player: new FakeAudioPlayer(true, false) }).sound.state.current).toBe('needsActivation');
    expect(setup().sound.state.current).toBe('on');
  });

  it('confirms with a pop when turned on and remembers it', () => {
    const { sound, player, voice } = setup({ voiceOn: false });
    sound.turnOn();
    expect(sound.state.current).toBe('on');
    expect(voice.on).toBe(true);
    expect(player.played).toEqual(['effects/pop.mp3']);
  });

  it('stops every sound and the music when turned off', async () => {
    const { sound, player, voice } = setup();
    sound.backgroundMusic(true);
    sound.announce([claimed], 'es');
    await settle();
    sound.turnOff();
    expect(sound.state.current).toBe('off');
    expect(voice.on).toBe(false);
    expect(player.stoppedAll).toBe(1);
    expect(player.playing).toEqual([]);
    expect(sound.track.current).toBeNull();
  });

  it('stays silent while off', () => {
    const { sound, player } = setup({ voiceOn: false });
    sound.effect('drum');
    sound.announce([ball(7)], 'es');
    sound.backgroundMusic(true);
    expect(player.sounds).toEqual([]);
    expect(player.loops).toEqual([]);
  });

  it('preloads every clip in the language of the display', () => {
    const { sound, player } = setup();
    sound.prepare('en');
    expect(player.preloaded).toContain('voice/en/ball-90.mp3');
    expect(player.preloaded).toContain('voice/en/won-bingo.mp3');
    expect(player.preloaded).toContain('effects/drum.mp3');
    expect(player.preloaded.some((url) => url.startsWith('voice/es/'))).toBe(false);
  });
});

describe('DisplaySound announcements', () => {
  it('calls a ball once it is shown', () => {
    const { sound, player, timer } = setup();
    sound.announce([ball(7)], 'es', BALL_DELAY_MS);
    expect(player.played).toEqual([]);
    timer.advance(BALL_DELAY_MS);
    expect(player.played).toEqual(['voice/es/ball-7.mp3']);
  });

  it('calls only the newest ball when another comes before it is called', () => {
    const { sound, player, timer } = setup();
    sound.announce([ball(7)], 'es', BALL_DELAY_MS);
    timer.advance(1000);
    sound.announce([ball(8)], 'es', BALL_DELAY_MS);
    timer.advance(BALL_DELAY_MS);
    expect(player.played).toEqual(['voice/es/ball-8.mp3']);
  });

  it('drops a queued ball when a newer one is called', async () => {
    const { sound, player } = setup();
    sound.announce([claimed], 'es');
    sound.announce([ball(7)], 'es');
    sound.announce([ball(8)], 'es');
    player.sound('voice/es/claimed-line.mp3')!.end();
    await settle();
    expect(player.played).toEqual(['voice/es/claimed-line.mp3', 'voice/es/ball-8.mp3']);
  });

  it('plays phrases one after the other', async () => {
    const { sound, player } = setup();
    sound.announce([claimed, phrase({ kind: 'claimed', figure: 'bingo' })], 'es');
    await settle();
    expect(player.played).toEqual(['voice/es/claimed-line.mp3']);
    player.sound('voice/es/claimed-line.mp3')!.end();
    await settle();
    expect(player.played).toEqual(['voice/es/claimed-line.mp3', 'voice/es/claimed-bingo.mp3']);
  });

  it('cuts the ball being called and drops pending balls when a claim comes', async () => {
    const { sound, player, timer } = setup();
    sound.announce([ball(7)], 'es');
    await settle();
    sound.announce([ball(8)], 'es', BALL_DELAY_MS);
    sound.announce([claimed], 'es');
    await settle();
    expect(player.sound('voice/es/ball-7.mp3')!.stopped).toBe(true);
    timer.advance(BALL_DELAY_MS);
    await settle();
    expect(player.played).toEqual(['voice/es/ball-7.mp3', 'voice/es/claimed-line.mp3']);
  });

  it('plays the effect quietly under its phrase and raises it when the voice ends', async () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 0.8, effects: 0.5, music: 1 }) });
    sound.announce([lineWon], 'es');
    await settle();
    const jingle = player.sound('effects/line-won.mp3')!;
    const voice = player.sound('voice/es/won-line.mp3')!;
    expect(jingle.volume).toBe(BACKING_VOLUME * 0.5);
    expect(voice.volume).toBe(0.8);
    expect(jingle.fades).toEqual([]);
    voice.end();
    await settle();
    expect(jingle.fades).toEqual([{ volume: 0.5, fadeMs: BACKING_RISE_MS }]);
  });

  it('plays draw effects at the effects level', () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 1, effects: 0.25, music: 1 }) });
    sound.effect('drum');
    expect(player.sounds.map((played) => [played.url, played.volume])).toEqual([['effects/drum.mp3', 0.25]]);
  });

  it('skips clips the catalog does not have', async () => {
    const { sound, player } = setup({ missing: ['voice/es/ball-7'] });
    sound.announce([ball(7)], 'es');
    await settle();
    expect(player.played).toEqual([]);
  });
});

describe('DisplaySound music', () => {
  it('loops one random track', () => {
    const { sound, player } = setup({ random: 0.5 });
    sound.backgroundMusic(true);
    expect(player.loops).toEqual([{ url: `music/${TRACKS[3]}.mp3`, volume: MUSIC_VOLUME }]);
    expect(sound.track.current).toBe(TRACKS[3]);
  });

  it('waits for the voice to finish before starting', async () => {
    const { sound, player } = setup();
    sound.announce([lineWon], 'es');
    await settle();
    sound.backgroundMusic(true);
    expect(player.loops).toEqual([]);
    player.sound('voice/es/won-line.mp3')!.end();
    player.sound('effects/line-won.mp3')!.end();
    await settle();
    expect(player.looping).toBe(`music/${TRACKS[0]}.mp3`);
  });

  it('fades out when it is no longer wanted', () => {
    const { sound, player } = setup();
    sound.backgroundMusic(true);
    sound.backgroundMusic(false);
    expect(player.stoppedLoops).toEqual([MUSIC_FADE_MS]);
    expect(sound.track.current).toBeNull();
  });

  it('switches at once to a chosen track while playing', () => {
    const { sound, player } = setup();
    sound.backgroundMusic(true);
    sound.chooseTrack('electro-swing');
    expect(player.looping).toBe('music/electro-swing.mp3');
    expect(sound.track.current).toBe('electro-swing');
  });

  it('keeps a track chosen in silence for the next time music plays', () => {
    const { sound, player } = setup();
    sound.chooseTrack('shop-theme');
    expect(player.loops).toEqual([]);
    expect(sound.chosen.current).toBe('shop-theme');
    sound.backgroundMusic(true);
    expect(player.looping).toBe('music/shop-theme.mp3');
  });

  it('steps to the next and previous track, wrapping around', () => {
    const { sound } = setup();
    sound.backgroundMusic(true);
    sound.stepTrack(-1);
    expect(sound.track.current).toBe(TRACKS.at(-1));
    sound.stepTrack(1);
    expect(sound.track.current).toBe(TRACKS[0]);
  });
});

describe('DisplaySound gala music', () => {
  const CABARET = 'music/cabaret.mp3';

  it('loops the cabaret track instead of the game music', () => {
    const { sound, player } = setup();
    sound.backgroundMusic(true);
    sound.galaMusic(true);
    expect(player.looping).toBe(CABARET);
    expect(player.loops.at(-1)).toEqual({ url: CABARET, volume: GALA_MUSIC_VOLUME });
    expect(sound.track.current).toBeNull();
  });

  it('keeps the game music away while the gala plays', () => {
    const { sound, player } = setup();
    sound.galaMusic(true);
    sound.backgroundMusic(true);
    expect(player.loops).toEqual([{ url: CABARET, volume: GALA_MUSIC_VOLUME }]);
  });

  it('starts the cabaret track only once', () => {
    const { sound, player } = setup();
    sound.galaMusic(true);
    sound.galaMusic(true);
    expect(player.loops).toHaveLength(1);
  });

  it('fades out when the gala ends and lets the game music come back', () => {
    const { sound, player } = setup();
    sound.galaMusic(true);
    sound.galaMusic(false);
    expect(player.stoppedLoops).toEqual([MUSIC_FADE_MS]);
    expect(player.looping).toBeNull();
    sound.backgroundMusic(true);
    expect(player.looping).toBe(`music/${TRACKS[0]}.mp3`);
  });

  it('plays at the music level and follows it', () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 1, effects: 1, music: 0.4 }) });
    sound.galaMusic(true);
    expect(player.loops[0]!.volume).toBeCloseTo(GALA_MUSIC_VOLUME * 0.4);
    sound.setLevel('music', 0.5);
    expect(player.loopVolumes).toEqual([GALA_MUSIC_VOLUME * 0.5]);
  });

  it('stays silent while the sound is off', () => {
    const { sound, player } = setup({ voiceOn: false });
    sound.galaMusic(true);
    expect(player.loops).toEqual([]);
  });

  it('stops with the sound and comes back when it is turned on again', () => {
    const { sound, player } = setup();
    sound.galaMusic(true);
    sound.turnOff();
    expect(player.looping).toBeNull();
    sound.turnOn();
    expect(player.looping).toBe(CABARET);
    expect(player.loops).toHaveLength(2);
  });

  it('plays the gala effects at the effects level', () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 1, effects: 0.5, music: 1 }) });
    sound.effect('drum-roll');
    sound.effect('fanfare');
    expect(player.sounds.map((played) => [played.url, played.volume])).toEqual([
      ['effects/drum-roll.mp3', 0.5],
      ['effects/fanfare.mp3', 0.5],
    ]);
  });
});

describe('DisplaySound mix', () => {
  it('saves each level and applies the music level at once', () => {
    const { sound, player, mix } = setup();
    sound.backgroundMusic(true);
    sound.setLevel('music', 0.5);
    expect(mix.mix).toEqual({ voice: 1, effects: 1, music: 0.5 });
    expect(sound.mix.current.music).toBe(0.5);
    expect(player.loopVolumes).toEqual([MUSIC_VOLUME * 0.5]);
  });

  it('starts the music at its saved level', () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 1, effects: 1, music: 0.2 }) });
    sound.backgroundMusic(true);
    expect(player.loops[0]!.volume).toBeCloseTo(MUSIC_VOLUME * 0.2);
  });

  it('calls balls at the voice level', () => {
    const { sound, player } = setup({ mix: new MemoryMixPreference({ voice: 0.6, effects: 1, music: 1 }) });
    sound.announce([ball(9)], 'es');
    expect(player.sound('voice/es/ball-9.mp3')!.volume).toBe(0.6);
  });
});
