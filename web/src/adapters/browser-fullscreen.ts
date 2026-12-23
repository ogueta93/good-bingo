import type { Fullscreen } from '../application/ports';

interface PrefixedDocument {
  readonly fullscreenEnabled?: boolean;
  readonly fullscreenElement?: Element | null;
  readonly webkitFullscreenEnabled?: boolean;
  readonly webkitFullscreenElement?: Element | null;
  exitFullscreen?: () => Promise<void>;
  webkitExitFullscreen?: () => void;
  readonly documentElement: PrefixedElement;
  addEventListener(type: string, listener: () => void): void;
  removeEventListener(type: string, listener: () => void): void;
}

interface PrefixedElement {
  requestFullscreen?: (options?: FullscreenOptions) => Promise<void>;
  webkitRequestFullscreen?: () => void;
}

const CHANGE_EVENTS = ['fullscreenchange', 'webkitfullscreenchange'] as const;

export class BrowserFullscreen implements Fullscreen {
  constructor(private readonly document: PrefixedDocument) {}

  get available(): boolean {
    return this.document.fullscreenEnabled === true || this.document.webkitFullscreenEnabled === true;
  }

  get active(): boolean {
    return (this.document.fullscreenElement ?? this.document.webkitFullscreenElement ?? null) !== null;
  }

  async toggle(): Promise<void> {
    if (!this.available) {
      return;
    }
    try {
      await (this.active ? this.leave() : this.enter());
    } catch {
      // A refused request leaves the page as it was.
    }
  }

  onChange(listener: () => void): () => void {
    CHANGE_EVENTS.forEach((type) => this.document.addEventListener(type, listener));
    return () => CHANGE_EVENTS.forEach((type) => this.document.removeEventListener(type, listener));
  }

  private async enter(): Promise<void> {
    const root = this.document.documentElement;
    if (root.requestFullscreen) {
      await root.requestFullscreen({ navigationUI: 'hide' });
    } else {
      root.webkitRequestFullscreen?.();
    }
  }

  private async leave(): Promise<void> {
    if (this.document.exitFullscreen) {
      await this.document.exitFullscreen();
    } else {
      this.document.webkitExitFullscreen?.();
    }
  }
}
