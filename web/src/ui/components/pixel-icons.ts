import type { NeonTone } from './NeonFrame.svelte';
import { PixelRaster, type PixelLayer } from './pixel-raster';

export const ICON_SIZE = 12;

export type IconName = 'coin' | 'bag' | 'ticket' | 'winner' | 'ball' | 'card' | 'board' | 'scratch' | 'mark' | 'star';

type Paint = (x: number, y: number) => string;
type Mask = (x: number, y: number) => boolean;

const CENTER = (ICON_SIZE - 1) / 2;

function disc(cx: number, cy: number, radius: number): Mask {
  return (x, y) => Math.hypot(x - cx, y - cy) <= radius;
}

function box(x0: number, y0: number, x1: number, y1: number): Mask {
  return (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

function star(cx: number, cy: number, outer: number, inner: number): Mask {
  const corners = Array.from({ length: 10 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / 5;
    const radius = index % 2 === 0 ? outer : inner;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)] as const;
  });
  return (x, y) => {
    let inside = false;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i, i += 1) {
      const [xi, yi] = corners[i]!;
      const [xj, yj] = corners[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };
}

function lit(base: string, x: number, y: number): string {
  const slope = x - CENTER + (y - CENTER);
  if (slope < -5) return 'l';
  if (slope > 4) return 'f';
  return base;
}

function shape(raster: PixelRaster, mask: Mask, paint: Paint, outline = true): void {
  raster.each((x, y) => (mask(x, y) ? paint(x, y) : undefined));
  if (!outline) return;
  const edges: [number, number][] = [];
  raster.each((x, y) => {
    if (!mask(x, y)) return undefined;
    const open = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ].some(([nx, ny]) => nx! < 0 || ny! < 0 || nx! >= ICON_SIZE || ny! >= ICON_SIZE || !mask(nx!, ny!));
    if (open) edges.push([x, y]);
    return undefined;
  });
  edges.forEach(([x, y]) => raster.set(x, y, 'o'));
}

const DRAW: Record<IconName, (raster: PixelRaster) => void> = {
  coin(raster) {
    shape(raster, disc(CENTER, CENTER, 5.6), (x, y) => {
      const ring = Math.hypot(x - CENTER, y - CENTER);
      return ring > 3 && ring < 3.9 ? 'f' : lit('t', x, y);
    });
    raster.pattern(4, 3, ['.ff.', 'f...', 'fff.', 'f...', '.ff.'], { f: 'd' });
  },
  bag(raster) {
    shape(raster, (x, y) => disc(CENTER, 7.4, 4.5)(x, y) || box(4, 1, 7, 4)(x, y), (x, y) => lit('t', x, y));
    raster.rect(4, 3, 4, 1, 'd');
    raster.pattern(4, 6, ['.dd.', 'd...', 'ddd.', 'd...', '.dd.'], { d: 'd' });
  },
  ticket(raster) {
    shape(raster, (x, y) => box(0, 2, 11, 9)(x, y) && !disc(-0.5, 5.5, 1.6)(x, y) && !disc(11.5, 5.5, 1.6)(x, y), (x, y) => lit('t', x, y));
    for (let y = 3; y <= 8; y += 2) raster.set(8, y, 'd');
    raster.rect(2, 4, 4, 1, 'l');
    raster.rect(2, 7, 3, 1, 'l');
  },
  winner(raster) {
    DRAW.ticket(raster);
    raster.rect(2, 4, 4, 1, 't');
    raster.rect(2, 7, 3, 1, 't');
    raster.pattern(1, 3, ['..w..', '.www.', 'wwwww', '.www.', '.w.w.'], { w: 'w' });
  },
  ball(raster) {
    shape(raster, disc(CENTER, CENTER, 5.6), (x, y) => lit('f', x, y));
    shape(raster, disc(CENTER, CENTER, 2.4), () => 'w', false);
  },
  card(raster) {
    shape(raster, box(0, 1, 11, 10), (x, y) => (y <= 3 ? 't' : 'w'));
    for (const cx of [2, 5, 8]) {
      for (const cy of [5, 8]) {
        if ((cx + cy) % 2 === 1) raster.rect(cx, cy, 2, 1, 'f');
      }
    }
  },
  board(raster) {
    shape(raster, box(0, 1, 11, 10), () => 'd');
    for (let y = 3; y <= 8; y += 2) {
      for (let x = 2; x <= 9; x += 2) {
        raster.set(x, y, (x + y) % 4 === 1 ? 'l' : 't');
      }
    }
  },
  scratch(raster) {
    shape(raster, box(0, 1, 11, 10), (x, y) => lit('t', x, y));
    raster.rect(2, 3, 8, 4, 'w');
    raster.line(3, 6, 6, 3, 'f');
    raster.line(6, 6, 9, 3, 'f');
    raster.rect(2, 8, 5, 1, 'd');
  },
  mark(raster) {
    shape(
      raster,
      (x, y) => {
        const distance = Math.hypot(x - CENTER, y - CENTER);
        return distance <= 5.7 && distance >= 3.3;
      },
      (x, y) => lit('t', x, y),
      false,
    );
  },
  star(raster) {
    shape(raster, star(CENTER, 6.2, 6.4, 2.7), (x, y) => lit('t', x, y));
  },
};

export const ICON_TONES: Record<IconName, NeonTone> = {
  coin: 'gold',
  bag: 'gold',
  ticket: 'pink',
  winner: 'gold',
  ball: 'cyan',
  card: 'cyan',
  board: 'violet',
  scratch: 'cyan',
  mark: 'pink',
  star: 'gold',
};

const cache = new Map<IconName, PixelLayer[]>();

export function iconLayers(name: IconName): PixelLayer[] {
  let layers = cache.get(name);
  if (!layers) {
    const raster = new PixelRaster(ICON_SIZE, ICON_SIZE);
    DRAW[name](raster);
    layers = raster.layers();
    cache.set(name, layers);
  }
  return layers;
}
