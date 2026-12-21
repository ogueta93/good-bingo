import type { Camera } from '../application/ports';

export class BrowserCamera implements Camera {
  constructor(
    private readonly secure: boolean,
    private readonly devices: MediaDevices | undefined,
  ) {}

  get available(): boolean {
    return this.secure && typeof this.devices?.getUserMedia === 'function';
  }

  open(): Promise<MediaStream> {
    if (!this.available || this.devices === undefined) {
      return Promise.reject(new Error('Camera not available'));
    }
    return this.devices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } },
    });
  }
}
