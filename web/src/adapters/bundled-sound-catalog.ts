import type { SoundCatalog } from '../application/ports';

const FILES = import.meta.glob<string>('../assets/sound/**/*.mp3', { query: '?url', import: 'default', eager: true });
const PREFIX = '../assets/sound/';

export class BundledSoundCatalog implements SoundCatalog {
  private readonly urls = new Map(
    Object.entries(FILES).map(([path, url]) => [path.slice(PREFIX.length, -'.mp3'.length), url]),
  );

  url(clip: string): string | undefined {
    return this.urls.get(clip);
  }
}
