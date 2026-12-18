import { Store, type Observable } from './observable';
import type { Speaker, VoicePreference } from './ports';

export type VoiceState = 'unavailable' | 'off' | 'needsActivation' | 'on';

export interface Phrase {
  readonly text: string;
  readonly lang: string;
  readonly ball?: boolean;
}

export class BallCaller {
  private readonly store: Store<VoiceState>;
  private queue: Phrase[] = [];
  private speaking = false;

  constructor(
    private readonly speaker: Speaker,
    private readonly preference: VoicePreference,
  ) {
    this.store = new Store(this.initialState());
  }

  get state(): Observable<VoiceState> {
    return this.store;
  }

  turnOn(confirmation: Phrase): void {
    if (!this.speaker.available) return;
    this.preference.save(true);
    this.store.set('on');
    this.enqueue([confirmation]);
  }

  turnOff(): void {
    if (!this.speaker.available) return;
    this.preference.save(false);
    this.store.set('off');
    this.queue = [];
    this.speaker.cancel();
  }

  call(phrases: readonly Phrase[]): void {
    if (this.store.current !== 'on' || phrases.length === 0) return;
    this.enqueue(phrases);
  }

  private initialState(): VoiceState {
    if (!this.speaker.available) return 'unavailable';
    if (!this.preference.load()) return 'off';
    return this.speaker.needsActivation() ? 'needsActivation' : 'on';
  }

  private enqueue(phrases: readonly Phrase[]): void {
    if (phrases.some((phrase) => phrase.ball)) {
      this.queue = this.queue.filter((phrase) => !phrase.ball);
    }
    this.queue.push(...phrases);
    void this.drain();
  }

  private async drain(): Promise<void> {
    if (this.speaking) return;
    this.speaking = true;
    try {
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        if (this.store.current !== 'on') break;
        await this.speaker.speak(next.text, next.lang).catch(() => undefined);
      }
    } finally {
      this.speaking = false;
    }
  }
}
