import type { NetworkSignals } from '../application/ports';

export class BrowserNetworkSignals implements NetworkSignals {
  constructor(
    private readonly target: Window,
    private readonly page: Document,
  ) {}

  onRecovered(listener: () => void): () => void {
    const whenVisible = () => {
      if (this.page.visibilityState === 'visible') {
        listener();
      }
    };
    this.target.addEventListener('online', listener);
    this.page.addEventListener('visibilitychange', whenVisible);
    return () => {
      this.target.removeEventListener('online', listener);
      this.page.removeEventListener('visibilitychange', whenVisible);
    };
  }
}
