import type { MixPreference } from '../application/ports';
import { FULL_MIX, withLevel, type Mix, type MixChannel } from '../domain/sounds';

export const MIX_STORAGE_KEY = 'good-bingo.mix.v1';

export class LocalStorageMixPreference implements MixPreference {
  constructor(private readonly storage: Storage) {}

  load(): Mix {
    try {
      const stored: unknown = JSON.parse(this.storage.getItem(MIX_STORAGE_KEY) ?? 'null');
      if (typeof stored !== 'object' || stored === null) return FULL_MIX;
      return (Object.keys(FULL_MIX) as MixChannel[]).reduce((mix, channel) => {
        const level = (stored as Record<string, unknown>)[channel];
        return typeof level === 'number' ? withLevel(mix, channel, level) : mix;
      }, FULL_MIX);
    } catch {
      return FULL_MIX;
    }
  }

  save(mix: Mix): void {
    try {
      this.storage.setItem(MIX_STORAGE_KEY, JSON.stringify(mix));
    } catch {
      return;
    }
  }
}
