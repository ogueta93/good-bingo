import {
  GALA_TRACK_CLIP,
  TRACKS,
  effectClip,
  steppedTrack,
  withLevel,
  everyAnnouncement,
  trackClip,
  voiceClip,
  type Announcement,
  type Effect,
  type Mix,
  type MixChannel,
  type Phrase,
  type Track,
  type VoiceLanguage,
} from '../domain/sounds';
import { Store, type Observable } from './observable';
import type { AudioPlayer, MixPreference, PlayingSound, SoundCatalog, Timer, TimerHandle, VoicePreference } from './ports';

export type SoundState = 'unavailable' | 'off' | 'needsActivation' | 'on';

export const MUSIC_VOLUME = 0.7;
/** The gala's music is the show itself, not a background, so it plays louder than the game music. */
export const GALA_MUSIC_VOLUME = 1;
export const MUSIC_FADE_MS = 800;
export const BACKING_VOLUME = 0.3;
export const BACKING_RISE_MS = 400;

interface QueuedClip {
  readonly voices: readonly string[];
  readonly backing: string | null;
  readonly ball: boolean;
}

export class DisplaySound {
  private readonly store: Store<SoundState>;
  private readonly playingTrack = new Store<Track | null>(null);
  private readonly chosenTrack = new Store<Track | null>(null);
  private readonly levels: Store<Mix>;
  private queue: QueuedClip[] = [];
  private speaking = false;
  private musicWanted = false;
  private galaWanted = false;
  private galaPlaying = false;
  private pendingBall: TimerHandle | null = null;
  private ballVoice: PlayingSound | null = null;

  constructor(
    private readonly player: AudioPlayer,
    private readonly catalog: SoundCatalog,
    private readonly preference: VoicePreference,
    private readonly mixPreference: MixPreference,
    private readonly timer: Timer,
    private readonly random: () => number = Math.random,
  ) {
    this.store = new Store(this.initialState());
    this.levels = new Store(mixPreference.load());
  }

  get state(): Observable<SoundState> {
    return this.store;
  }

  /** The track playing now. */
  get track(): Observable<Track | null> {
    return this.playingTrack;
  }

  /** The track picked to start the next time music plays. */
  get chosen(): Observable<Track | null> {
    return this.chosenTrack;
  }

  get mix(): Observable<Mix> {
    return this.levels;
  }

  setLevel(channel: MixChannel, level: number): void {
    const mix = withLevel(this.levels.current, channel, level);
    this.levels.set(mix);
    this.mixPreference.save(mix);
    if (channel === 'music' && this.playingTrack.current) this.player.loopVolume(this.musicVolume);
    if (channel === 'music' && this.galaPlaying) this.player.loopVolume(this.galaVolume);
  }

  prepare(language: VoiceLanguage): void {
    if (!this.player.available) return;
    this.player.preload(this.urls(everyAnnouncement(), language));
  }

  turnOn(): void {
    if (!this.player.available) return;
    this.preference.save(true);
    this.store.set('on');
    this.effect('pop');
    this.refreshMusic(0);
  }

  turnOff(): void {
    if (!this.player.available) return;
    this.preference.save(false);
    this.store.set('off');
    this.queue = [];
    this.cancelPendingBall();
    this.player.stopAll();
    this.playingTrack.set(null);
    this.galaPlaying = false;
  }

  effect(effect: Effect): void {
    if (!this.on) return;
    const url = this.catalog.url(effectClip(effect));
    if (url) this.player.play(url, this.levels.current.effects);
  }

  /**
   * Ball calls wait `ballDelayMs`, until the ball is shown; a newer ball replaces a ball not yet called.
   * Claim announcements take priority: they cut the ball being called and drop the balls not yet called.
   */
  announce(items: readonly Announcement[], language: VoiceLanguage, ballDelayMs = 0): void {
    if (!this.on || items.length === 0) return;
    const balls = items.filter((item) => item.kind === 'phrase' && item.phrase.kind === 'ball');
    const others = items.filter((item) => !balls.includes(item));
    if (others.length > 0) {
      this.silenceBalls();
      this.enqueue(this.clips(others, language, false));
      return;
    }
    const lastBall = balls.at(-1);
    if (!lastBall) return;
    this.cancelPendingBall();
    this.queue = this.queue.filter((clip) => !clip.ball);
    const call = () => {
      this.pendingBall = null;
      this.enqueue(this.clips([lastBall], language, true));
    };
    if (ballDelayMs > 0) this.pendingBall = this.timer.after(ballDelayMs, call);
    else call();
  }

  backgroundMusic(wanted: boolean): void {
    this.musicWanted = wanted;
    this.refreshMusic(MUSIC_FADE_MS);
  }

  /** While the awards gala plays, its own track loops instead of the game music. */
  galaMusic(wanted: boolean): void {
    this.galaWanted = wanted;
    this.refreshMusic(MUSIC_FADE_MS);
  }

  chooseTrack(track: Track): void {
    this.chosenTrack.set(track);
    if (this.playingTrack.current) this.startTrack(track);
  }

  stepTrack(step: 1 | -1): void {
    this.chooseTrack(steppedTrack(this.playingTrack.current ?? this.chosenTrack.current, step));
  }

  private get galaVolume(): number {
    return GALA_MUSIC_VOLUME * this.levels.current.music;
  }

  private get musicVolume(): number {
    return MUSIC_VOLUME * this.levels.current.music;
  }

  private get on(): boolean {
    return this.store.current === 'on';
  }

  private initialState(): SoundState {
    if (!this.player.available) return 'unavailable';
    if (!this.preference.load()) return 'off';
    return this.player.needsActivation() ? 'needsActivation' : 'on';
  }

  private urls(items: readonly Announcement[], language: VoiceLanguage): string[] {
    return items.flatMap((item) => {
      const clip = this.clip(item, language);
      return [...(clip.backing ? [clip.backing] : []), ...clip.voices];
    });
  }

  private clips(items: readonly Announcement[], language: VoiceLanguage, ball: boolean): QueuedClip[] {
    return items.map((item) => ({ ...this.clip(item, language), ball }));
  }

  private clip(item: Announcement, language: VoiceLanguage): Omit<QueuedClip, 'ball'> {
    const voices = (phrases: readonly Phrase[]) =>
      phrases.flatMap((phrase) => this.catalog.url(voiceClip(phrase, language)) ?? []);
    switch (item.kind) {
      case 'phrase':
        return { voices: voices([item.phrase]), backing: null };
      case 'effect':
        return { voices: [], backing: this.catalog.url(effectClip(item.effect)) ?? null };
      case 'backed':
        return { voices: voices(item.phrases), backing: this.catalog.url(effectClip(item.effect)) ?? null };
    }
  }

  private enqueue(clips: readonly QueuedClip[]): void {
    if (clips.length === 0) return;
    this.queue.push(...clips);
    void this.drain();
  }

  private async drain(): Promise<void> {
    if (this.speaking) return;
    this.speaking = true;
    try {
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        if (!this.on) break;
        await this.play(next);
      }
    } finally {
      this.speaking = false;
    }
    this.refreshMusic(0);
  }

  private async play(clip: QueuedClip): Promise<void> {
    const { voice: voiceLevel, effects } = this.levels.current;
    const backing = clip.backing ? this.player.play(clip.backing, clip.voices.length > 0 ? BACKING_VOLUME * effects : effects) : null;
    for (const url of clip.voices) {
      if (!this.on) return;
      const voice = this.player.play(url, voiceLevel);
      if (clip.ball) this.ballVoice = voice;
      await voice.finished;
      if (this.ballVoice === voice) this.ballVoice = null;
    }
    backing?.fadeTo(effects, BACKING_RISE_MS);
    await backing?.finished;
  }

  private silenceBalls(): void {
    this.cancelPendingBall();
    this.queue = this.queue.filter((clip) => !clip.ball);
    this.ballVoice?.stop();
  }

  private cancelPendingBall(): void {
    if (this.pendingBall === null) return;
    this.timer.cancel(this.pendingBall);
    this.pendingBall = null;
  }

  private refreshMusic(fadeMs: number): void {
    if (this.refreshGalaMusic(fadeMs)) return;
    const playing = this.playingTrack.current !== null;
    if (!this.musicWanted || !this.on) {
      if (!playing) return;
      this.player.stopLoop(fadeMs);
      this.playingTrack.set(null);
      return;
    }
    if (playing || this.speaking || this.queue.length > 0) return;
    this.startTrack(this.chosenTrack.current ?? this.pickTrack());
  }

  /** Returns whether the gala owns the music. */
  private refreshGalaMusic(fadeMs: number): boolean {
    if (!this.galaWanted) {
      if (this.galaPlaying) {
        this.player.stopLoop(fadeMs);
        this.galaPlaying = false;
      }
      return false;
    }
    if (this.playingTrack.current !== null) {
      this.player.stopLoop(0);
      this.playingTrack.set(null);
    }
    const url = this.catalog.url(GALA_TRACK_CLIP);
    if (this.on && !this.galaPlaying && url) {
      this.player.loop(url, this.galaVolume);
      this.galaPlaying = true;
    }
    if (!this.on && this.galaPlaying) {
      this.player.stopLoop(fadeMs);
      this.galaPlaying = false;
    }
    return true;
  }

  private startTrack(track: Track): void {
    const url = this.catalog.url(trackClip(track));
    if (!url) return;
    this.player.loop(url, this.musicVolume);
    this.playingTrack.set(track);
  }

  private pickTrack(): Track {
    return TRACKS[Math.min(TRACKS.length - 1, Math.floor(this.random() * TRACKS.length))]!;
  }
}
