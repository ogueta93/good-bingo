export interface PixelLayer {
  readonly key: string;
  readonly path: string;
}

export class PixelRaster {
  private readonly cells: (string | null)[];

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.cells = Array.from({ length: width * height }, () => null);
  }

  set(x: number, y: number, key: string | null): void {
    const column = Math.round(x);
    const row = Math.round(y);
    if (column < 0 || row < 0 || column >= this.width || row >= this.height) {
      return;
    }
    this.cells[row * this.width + column] = key;
  }

  get(x: number, y: number): string | null {
    return this.cells[y * this.width + x] ?? null;
  }

  each(paint: (x: number, y: number) => string | null | undefined): void {
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        const key = paint(x, y);
        if (key !== undefined) {
          this.set(x, y, key);
        }
      }
    }
  }

  rect(x: number, y: number, width: number, height: number, key: string): void {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        this.set(column, row, key);
      }
    }
  }

  pattern(x: number, y: number, rows: readonly string[], keys: Readonly<Record<string, string>>): void {
    rows.forEach((line, row) => {
      [...line].forEach((cell, column) => {
        const key = keys[cell];
        if (key) {
          this.set(x + column, y + row, key);
        }
      });
    });
  }

  line(x0: number, y0: number, x1: number, y1: number, key: string): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let step = 0; step <= steps; step += 1) {
      this.set(x0 + ((x1 - x0) * step) / steps, y0 + ((y1 - y0) * step) / steps, key);
    }
  }

  layers(): PixelLayer[] {
    const paths = new Map<string, string>();
    for (let y = 0; y < this.height; y += 1) {
      let x = 0;
      while (x < this.width) {
        const key = this.get(x, y);
        let end = x + 1;
        while (end < this.width && this.get(end, y) === key) {
          end += 1;
        }
        if (key) {
          paths.set(key, `${paths.get(key) ?? ''}M${x} ${y}h${end - x}v1h${x - end}z`);
        }
        x = end;
      }
    }
    return [...paths].map(([key, path]) => ({ key, path }));
  }
}
