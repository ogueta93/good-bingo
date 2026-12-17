import type { Timer, TimerHandle } from '../application/ports';

export class BrowserTimer implements Timer {
  now(): number {
    return Date.now();
  }

  after(milliseconds: number, callback: () => void): TimerHandle {
    return setTimeout(callback, milliseconds);
  }

  cancel(handle: TimerHandle): void {
    clearTimeout(handle as ReturnType<typeof setTimeout>);
  }
}
