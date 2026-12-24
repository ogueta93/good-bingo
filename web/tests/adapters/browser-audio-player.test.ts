import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BrowserAudioPlayer } from '../../src/adapters/browser-audio-player';

class FakeAudio {
  src = '';
  volume = 1;
  loop = false;
  preload = '';
  paused = true;
  loaded = false;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onpause: (() => void) | null = null;
  failPlay = false;

  play(): Promise<void> {
    if (this.failPlay) return Promise.reject(new Error('Not allowed'));
    this.paused = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
  }

  load(): void {
    this.loaded = true;
  }
}

function setup({ hasBeenActive = true, failPlay = false } = {}) {
  const created: FakeAudio[] = [];
  const player = new BrowserAudioPlayer(
    () => {
      const audio = new FakeAudio();
      audio.failPlay = failPlay;
      created.push(audio);
      return audio as unknown as HTMLAudioElement;
    },
    { userActivation: { hasBeenActive } },
  );
  return { player, created };
}

describe('BrowserAudioPlayer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is unavailable without audio support', () => {
    expect(new BrowserAudioPlayer(undefined, {}).available).toBe(false);
    expect(setup().player.available).toBe(true);
  });

  it('needs a user gesture until the page has been interacted with', () => {
    expect(setup({ hasBeenActive: false }).player.needsActivation()).toBe(true);
    expect(setup().player.needsActivation()).toBe(false);
  });

  it('preloads each clip once', () => {
    const { player, created } = setup();
    player.preload(['a.mp3', 'b.mp3', 'a.mp3']);
    expect(created.map((audio) => [audio.src, audio.preload, audio.loaded])).toEqual([
      ['a.mp3', 'auto', true],
      ['b.mp3', 'auto', true],
    ]);
  });

  it('plays a clip at a volume and finishes when it ends', async () => {
    const { player, created } = setup();
    const sound = player.play('ball.mp3', 0.4);
    const [audio] = created;
    expect(audio!.src).toBe('ball.mp3');
    expect(audio!.volume).toBe(0.4);
    expect(audio!.paused).toBe(false);
    let finished = false;
    void sound.finished.then(() => (finished = true));
    audio!.onended!();
    await Promise.resolve();
    expect(finished).toBe(true);
  });

  it('finishes at once when the browser refuses to play', async () => {
    const { player } = setup({ failPlay: true });
    await expect(player.play('ball.mp3').finished).resolves.toBeUndefined();
  });

  it('stops a clip, ending it', async () => {
    const { player, created } = setup();
    const sound = player.play('ball.mp3');
    sound.stop();
    expect(created[0]!.paused).toBe(true);
    await expect(sound.finished).resolves.toBeUndefined();
  });

  it('fades a clip to a new volume', () => {
    const { player, created } = setup();
    player.play('jingle.mp3', 0.3).fadeTo(1, 400);
    vi.advanceTimersByTime(200);
    expect(created[0]!.volume).toBeGreaterThan(0.3);
    expect(created[0]!.volume).toBeLessThan(1);
    vi.advanceTimersByTime(200);
    expect(created[0]!.volume).toBe(1);
  });

  it('loops one track, replacing the one before', () => {
    const { player, created } = setup();
    player.loop('one.mp3', 0.35);
    player.loop('two.mp3', 0.35);
    const [one, two] = created;
    expect(one!.paused).toBe(true);
    expect(two!.loop).toBe(true);
    expect(two!.paused).toBe(false);
    player.loopVolume(0.1);
    expect(two!.volume).toBe(0.1);
  });

  it('fades the track out before pausing it', () => {
    const { player, created } = setup();
    player.loop('one.mp3', 0.4);
    player.stopLoop(800);
    vi.advanceTimersByTime(400);
    expect(created[0]!.paused).toBe(false);
    expect(created[0]!.volume).toBeLessThan(0.4);
    vi.advanceTimersByTime(400);
    expect(created[0]!.volume).toBe(0);
    expect(created[0]!.paused).toBe(true);
  });

  it('silences a fading track as soon as another starts', () => {
    const { player, created } = setup();
    player.loop('game.mp3', 0.7);
    player.stopLoop(800);
    player.loop('gala.mp3', 1);
    expect(created.map((audio) => audio.paused)).toEqual([true, false]);
    vi.advanceTimersByTime(800);
    expect(created[1]!.volume).toBe(1);
    expect(created[1]!.paused).toBe(false);
  });

  it('silences a fading track when everything stops', () => {
    const { player, created } = setup();
    player.loop('game.mp3', 0.7);
    player.stopLoop(800);
    player.stopAll();
    expect(created[0]!.paused).toBe(true);
  });

  it('finishes a clip the system pauses', async () => {
    const { player, created } = setup();
    const sound = player.play('ball.mp3');
    created[0]!.onpause!();
    await expect(sound.finished).resolves.toBeUndefined();
  });

  it('stops every clip and the music at once', async () => {
    const { player, created } = setup();
    const sound = player.play('ball.mp3');
    player.loop('one.mp3', 0.4);
    player.stopAll();
    expect(created.every((audio) => audio.paused)).toBe(true);
    await expect(sound.finished).resolves.toBeUndefined();
  });
});
