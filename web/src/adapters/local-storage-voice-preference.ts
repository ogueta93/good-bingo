import type { VoicePreference } from '../application/ports';

export const VOICE_STORAGE_KEY = 'good-bingo.voice.v1';

export class LocalStorageVoicePreference implements VoicePreference {
  constructor(private readonly storage: Storage) {}

  load(): boolean {
    try {
      return this.storage.getItem(VOICE_STORAGE_KEY) !== 'off';
    } catch {
      return true;
    }
  }

  save(on: boolean): void {
    try {
      this.storage.setItem(VOICE_STORAGE_KEY, on ? 'on' : 'off');
    } catch {
      return;
    }
  }
}
