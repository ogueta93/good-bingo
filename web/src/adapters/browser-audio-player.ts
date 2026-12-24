import type { AudioPlayer, PlayingSound } from '../application/ports';

const FADE_STEP_MS = 50;

interface ActivationNavigator {
  readonly userActivation?: { readonly hasBeenActive: boolean };
}

export class BrowserAudioPlayer implements AudioPlayer {
  private readonly preloaded = new Map<string, HTMLAudioElement>();
  private readonly playing = new Map<HTMLAudioElement, () => void>();
  private music: HTMLAudioElement | null = null;
  private fadingOut: HTMLAudioElement | null = null;
  private fading: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly createAudio: (() => HTMLAudioElement) | undefined,
    private readonly navigator: ActivationNavigator,
  ) {}

  get available(): boolean {
    return this.createAudio !== undefined;
  }

  needsActivation(): boolean {
    return !(this.navigator.userActivation?.hasBeenActive ?? false);
  }

  preload(urls: readonly string[]): void {
    for (const url of urls) {
      if (this.preloaded.has(url)) continue;
      const audio = this.audio(url);
      if (!audio) return;
      audio.preload = 'auto';
      audio.load();
      this.preloaded.set(url, audio);
    }
  }

  play(url: string, volume = 1): PlayingSound {
    const audio = this.audio(url);
    if (!audio) return { finished: Promise.resolve(), fadeTo: () => undefined, stop: () => undefined };
    audio.volume = volume;
    let fading: ReturnType<typeof setInterval> | undefined;
    let done = () => {};
    const finished = new Promise<void>((resolve) => {
      done = () => {
        clearInterval(fading);
        this.playing.delete(audio);
        audio.onended = null;
        audio.onerror = null;
        audio.onpause = null;
        resolve();
      };
      this.playing.set(audio, done);
      audio.onended = done;
      audio.onerror = done;
      audio.onpause = done;
      audio.play().catch(done);
    });
    return {
      finished,
      fadeTo: (target, fadeMs) => {
        clearInterval(fading);
        fading = fade(audio, target, fadeMs);
      },
      stop: () => {
        audio.pause();
        done();
      },
    };
  }

  loop(url: string, volume: number): void {
    this.stopMusic();
    const audio = this.audio(url);
    if (!audio) return;
    audio.loop = true;
    audio.volume = volume;
    this.music = audio;
    audio.play().catch(() => undefined);
  }

  loopVolume(volume: number): void {
    if (this.music) this.music.volume = volume;
  }

  stopLoop(fadeMs: number): void {
    const audio = this.music;
    if (!audio) return;
    this.music = null;
    this.silenceFadingTrack();
    this.fadingOut = audio;
    this.fading = fade(audio, 0, fadeMs, () => this.silenceFadingTrack());
  }

  stopAll(): void {
    for (const [audio, done] of [...this.playing]) {
      audio.pause();
      done();
    }
    this.stopMusic();
  }

  private stopMusic(): void {
    this.silenceFadingTrack();
    this.music?.pause();
    this.music = null;
  }

  private silenceFadingTrack(): void {
    clearInterval(this.fading);
    this.fadingOut?.pause();
    this.fadingOut = null;
  }

  private audio(url: string): HTMLAudioElement | null {
    if (!this.createAudio) return null;
    const audio = this.createAudio();
    audio.src = url;
    return audio;
  }
}

function fade(audio: HTMLAudioElement, target: number, fadeMs: number, onEnd?: () => void): ReturnType<typeof setInterval> | undefined {
  const steps = Math.max(1, Math.round(fadeMs / FADE_STEP_MS));
  const step = (target - audio.volume) / steps;
  if (fadeMs <= 0 || step === 0) {
    audio.volume = target;
    onEnd?.();
    return undefined;
  }
  let remaining = steps;
  const timer = setInterval(() => {
    remaining -= 1;
    audio.volume = remaining <= 0 ? target : Math.min(1, Math.max(0, audio.volume + step));
    if (remaining > 0) return;
    clearInterval(timer);
    onEnd?.();
  }, FADE_STEP_MS);
  return timer;
}
