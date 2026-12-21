import { describe, expect, it, vi } from 'vitest';
import { BrowserFullscreen } from '../../src/adapters/browser-fullscreen';

class FakeDocument {
  fullscreenEnabled?: boolean;
  fullscreenElement: Element | null = null;
  webkitFullscreenEnabled?: boolean;
  webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void>;
  webkitExitFullscreen?: () => void;
  readonly listeners = new Map<string, Set<() => void>>();
  readonly documentElement: {
    requestFullscreen?: (options?: FullscreenOptions) => Promise<void>;
    webkitRequestFullscreen?: () => void;
  } = {};

  addEventListener(type: string, listener: () => void): void {
    this.listeners.set(type, (this.listeners.get(type) ?? new Set()).add(listener));
  }

  removeEventListener(type: string, listener: () => void): void {
    this.listeners.get(type)?.delete(listener);
  }

  dispatch(type: string): void {
    this.listeners.get(type)?.forEach((listener) => listener());
  }
}

function standardDocument(): FakeDocument {
  const fake = new FakeDocument();
  const root = {} as Element;
  fake.fullscreenEnabled = true;
  fake.documentElement.requestFullscreen = vi.fn(async () => {
    fake.fullscreenElement = root;
  });
  fake.exitFullscreen = vi.fn(async () => {
    fake.fullscreenElement = null;
  });
  return fake;
}

describe('BrowserFullscreen', () => {
  it('is unavailable where the browser does not allow fullscreen', async () => {
    const fake = new FakeDocument();
    fake.documentElement.requestFullscreen = vi.fn(async () => {});
    const fullscreen = new BrowserFullscreen(fake);

    await fullscreen.toggle();

    expect(fullscreen.available).toBe(false);
    expect(fake.documentElement.requestFullscreen).not.toHaveBeenCalled();
  });

  it('enters fullscreen hiding the navigation and leaves it on the next toggle', async () => {
    const fake = standardDocument();
    const fullscreen = new BrowserFullscreen(fake);

    await fullscreen.toggle();
    expect(fake.documentElement.requestFullscreen).toHaveBeenCalledWith({ navigationUI: 'hide' });
    expect(fullscreen.active).toBe(true);

    await fullscreen.toggle();
    expect(fake.exitFullscreen).toHaveBeenCalled();
    expect(fullscreen.active).toBe(false);
  });

  it('uses the prefixed API of older WebKit browsers', async () => {
    const fake = new FakeDocument();
    fake.webkitFullscreenEnabled = true;
    fake.documentElement.webkitRequestFullscreen = vi.fn();
    fake.webkitExitFullscreen = vi.fn();
    const fullscreen = new BrowserFullscreen(fake);

    await fullscreen.toggle();
    expect(fake.documentElement.webkitRequestFullscreen).toHaveBeenCalled();

    fake.webkitFullscreenElement = {} as Element;
    await fullscreen.toggle();
    expect(fake.webkitExitFullscreen).toHaveBeenCalled();
  });

  it('keeps the page as it was when the browser refuses the request', async () => {
    const fake = standardDocument();
    fake.documentElement.requestFullscreen = vi.fn(async () => {
      throw new TypeError('Permissions check failed');
    });
    const fullscreen = new BrowserFullscreen(fake);

    await expect(fullscreen.toggle()).resolves.toBeUndefined();
    expect(fullscreen.active).toBe(false);
  });

  it('reports changes from the standard and prefixed events until unsubscribed', () => {
    const fake = standardDocument();
    const fullscreen = new BrowserFullscreen(fake);
    const listener = vi.fn();

    const stop = fullscreen.onChange(listener);
    fake.dispatch('fullscreenchange');
    fake.dispatch('webkitfullscreenchange');
    stop();
    fake.dispatch('fullscreenchange');

    expect(listener).toHaveBeenCalledTimes(2);
  });
});
