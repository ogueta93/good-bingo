import type { NeonTone } from './NeonFrame.svelte';
import type { DetailedIconName } from './detailed-icons';
import { PixelRaster, type PixelLayer } from './pixel-raster';

export const ICON_SIZE = 12;

export type IconName = 'coin' | 'bag' | 'ticket' | 'winner' | 'ball' | 'board' | 'scratch' | 'mark' | 'star' | 'rest' | 'exit' | 'person' | 'back' | 'next' | 'filter' | 'sort' | 'check' | 'cross' | 'minus' | 'plus' | 'pause' | 'speaker' | 'muted' | 'music' | 'settings' | 'line' | 'camera' | 'fullscreen' | 'fullscreenExit' | 'viewCarousel' | 'viewList' | 'viewCompact' | 'phone' | 'phoneOff';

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

function segment(x0: number, y0: number, x1: number, y1: number, width: number): Mask {
  return (x, y) => {
    const length = (x1 - x0) ** 2 + (y1 - y0) ** 2;
    const along = Math.max(0, Math.min(1, ((x - x0) * (x1 - x0) + (y - y0) * (y1 - y0)) / length));
    return Math.hypot(x - (x0 + along * (x1 - x0)), y - (y0 + along * (y1 - y0))) <= width;
  };
}

function arrowLeft(x: number, y: number): boolean {
  return (x >= 1 && x <= 5 && Math.abs(y - CENTER) <= x - 0.5) || box(5, 4, 10, 7)(x, y);
}

function lit(base: string, x: number, y: number): string {
  const slope = x - CENTER + (y - CENTER);
  if (slope < -5) return 'l';
  if (slope > 4) return 'f';
  return base;
}

function paintPhone(raster: PixelRaster): void {
  shape(raster, box(2, 0, 9, 11), (x, y) => lit('t', x, y));
  raster.rect(4, 2, 4, 6, 'd');
  raster.rect(5, 9, 2, 1, 'w');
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

function mirrored(quadrant: Mask): Mask {
  const fold = (value: number) => Math.min(value, ICON_SIZE - 1 - value);
  return (x, y) => quadrant(fold(x), fold(y));
}

const OUTWARD_CORNERS = mirrored((x, y) => (x <= 1 && y <= 4) || (y <= 1 && x <= 4));
const INWARD_CORNERS = mirrored((x, y) => (x >= 3 && x <= 4 && y <= 4) || (y >= 3 && y <= 4 && x <= 4));

const DRAW: Record<Exclude<IconName, DetailedIconName>, (raster: PixelRaster) => void> = {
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
  exit(raster) {
    shape(raster, box(0, 0, 6, 11), () => 'd');
    raster.rect(1, 1, 5, 10, 't');
    raster.set(4, 6, 'w');
    raster.rect(6, 5, 4, 2, 'w');
    raster.pattern(9, 3, ['w..', 'ww.', 'www', 'www', 'ww.', 'w..'], { w: 'w' });
  },
  person(raster) {
    shape(raster, disc(CENTER, 3, 2.6), (x, y) => lit('t', x, y));
    shape(raster, (x, y) => y >= 7 && disc(CENTER, 12, 5.4)(x, y), (x, y) => lit('t', x, y));
  },
  back(raster) {
    shape(raster, arrowLeft, (x, y) => lit('t', x, y));
  },
  next(raster) {
    shape(raster, (x, y) => arrowLeft(ICON_SIZE - 1 - x, y), (x, y) => lit('t', x, y));
  },
  filter(raster) {
    shape(
      raster,
      (x, y) => (y >= 1 && y <= 5 && Math.abs(x - CENTER) <= 6.5 - y) || box(4, 5, 7, 10)(x, y),
      (x, y) => lit('t', x, y),
    );
  },
  sort(raster) {
    shape(
      raster,
      (x, y) =>
        box(0, 1, 3, 2)(x, y) ||
        box(0, 5, 5, 6)(x, y) ||
        box(0, 9, 7, 10)(x, y) ||
        box(9, 0, 10, 8)(x, y) ||
        (y >= 8 && y <= 11 && Math.abs(x - 9.5) <= 11.5 - y),
      (x, y) => lit('t', x, y),
    );
  },
  camera(raster) {
    shape(
      raster,
      (x, y) =>
        (box(0, 3, 11, 10)(x, y) || box(3, 1, 7, 3)(x, y)) && Math.hypot(x - CENTER, y - 6.5) > 1.6,
      (x, y) => lit('t', x, y),
    );
  },
  fullscreen(raster) {
    shape(raster, OUTWARD_CORNERS, () => 't', false);
  },
  fullscreenExit(raster) {
    shape(raster, INWARD_CORNERS, () => 't', false);
  },
  viewCarousel(raster) {
    shape(raster, (x, y) => box(3, 1, 8, 10)(x, y) || box(0, 3, 1, 8)(x, y) || box(10, 3, 11, 8)(x, y), (x, y) => lit('t', x, y));
  },
  viewList(raster) {
    shape(raster, (x, y) => box(0, 0, 11, 4)(x, y) || box(0, 7, 11, 11)(x, y), (x, y) => lit('t', x, y));
  },
  viewCompact(raster) {
    shape(raster, (x, y) => box(0, 0, 11, 2)(x, y) || box(0, 4, 11, 6)(x, y) || box(0, 9, 11, 11)(x, y), (x, y) => lit('t', x, y));
  },
  phone(raster) {
    paintPhone(raster);
  },
  phoneOff(raster) {
    paintPhone(raster);
    raster.line(1, 10, 10, 1, 'w');
  },
  check(raster) {
    shape(raster, (x, y) => segment(1.5, 6, 4.5, 9, 1.2)(x, y) || segment(4.5, 9, 10, 2.5, 1.2)(x, y), (x, y) => lit('t', x, y), false);
  },
  minus(raster) {
    shape(raster, box(1, 4, 10, 7), (x, y) => lit('t', x, y));
  },
  plus(raster) {
    shape(raster, (x, y) => box(1, 4, 10, 7)(x, y) || box(4, 1, 7, 10)(x, y), (x, y) => lit('t', x, y));
  },
  speaker(raster) {
    raster.pattern(0, 0, SPEAKER, SPEAKER_KEYS);
    raster.pattern(8, 1, ['..w.', '...w', 'w..w', '.w.w', '.w.w', '.w.w', '.w.w', 'w..w', '...w', '..w.'], { w: 'w' });
  },
  muted(raster) {
    raster.pattern(0, 0, SPEAKER, SPEAKER_KEYS);
    raster.pattern(8, 4, ['w..w', '.ww.', '.ww.', 'w..w'], { w: 'w' });
  },
  music(raster) {
    raster.pattern(0, 0, MUSIC, SPEAKER_KEYS);
  },
  pause(raster) {
    shape(raster, (x, y) => box(2, 1, 4, 10)(x, y) || box(7, 1, 9, 10)(x, y), (x, y) => lit('t', x, y));
  },
  cross(raster) {
    shape(raster, (x, y) => segment(2, 2, 9, 9, 1.2)(x, y) || segment(9, 2, 2, 9, 1.2)(x, y), (x, y) => lit('t', x, y), false);
  },
};

export const ICON_TONES: Record<IconName, NeonTone> = {
  coin: 'gold',
  bag: 'gold',
  ticket: 'pink',
  winner: 'gold',
  ball: 'cyan',
  board: 'violet',
  scratch: 'cyan',
  mark: 'pink',
  star: 'gold',
  line: 'violet',
  rest: 'violet',
  exit: 'pink',
  person: 'cyan',
  back: 'cyan',
  next: 'cyan',
  filter: 'violet',
  sort: 'violet',
  check: 'green',
  cross: 'pink',
  minus: 'cyan',
  plus: 'cyan',
  pause: 'cyan',
  speaker: 'green',
  muted: 'steel',
  music: 'pink',
  settings: 'cyan',
  camera: 'cyan',
  fullscreen: 'cyan',
  fullscreenExit: 'pink',
  viewCarousel: 'cyan',
  viewList: 'cyan',
  viewCompact: 'cyan',
  phone: 'cyan',
  phoneOff: 'steel',
};

const SPEAKER = [
  '.......',
  '.....oo',
  '....olo',
  '...olto',
  'ooootto',
  'offotto',
  'offotto',
  'ooootto',
  '...otto',
  '....oto',
  '.....oo',
  '.......',
];

const MUSIC = [
  '...ooooooooo',
  '...olllllllo',
  '...ottttttto',
  '...otoooooto',
  '...oto...oto',
  '...oto...oto',
  '...oto...oto',
  '.oooto.oooto',
  'olltto' + 'olltto',
  'ottffo' + 'ottffo',
  '.oooo.' + '.oooo.',
  '............',
];

const SPEAKER_KEYS = { o: 'o', t: 't', l: 'l', f: 'f' };

const cache = new Map<IconName, PixelLayer[]>();

export function isDetailedIcon(name: IconName): name is DetailedIconName {
  return name === 'coin' || name === 'bag' || name === 'ball' || name === 'ticket' || name === 'winner' || name === 'rest' || name === 'settings' || name === 'line';
}

export function iconLayers(name: Exclude<IconName, DetailedIconName>): PixelLayer[] {
  let layers = cache.get(name);
  if (!layers) {
    const raster = new PixelRaster(ICON_SIZE, ICON_SIZE);
    DRAW[name](raster);
    layers = raster.layers();
    cache.set(name, layers);
  }
  return layers;
}
