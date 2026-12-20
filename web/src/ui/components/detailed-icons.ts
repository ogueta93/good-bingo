import { ballLayers, type Shade } from './ball-art';
import { PixelRaster, type PixelLayer } from './pixel-raster';

export type DetailedIconName = 'coin' | 'bag' | 'ball' | 'ticket' | 'winner' | 'rest' | 'settings' | 'line';

export const DETAILED_ICON_SIZE = 24;

const LINE_ICON_SIZE = 30;

export function detailedIconSize(name: DetailedIconName): number {
  return name === 'line' ? LINE_ICON_SIZE : DETAILED_ICON_SIZE;
}

type Mask = (x: number, y: number) => boolean;

const CENTER = (DETAILED_ICON_SIZE - 1) / 2;

const BALL_KEYS: Record<Shade, string> = {
  edge: 'o',
  deep: 'd',
  shadow: 'f',
  base: 't',
  light: 'l',
  shine: 'l',
  face: 'w',
  faceShadow: 's',
};

function ellipse(cx: number, cy: number, rx: number, ry: number): Mask {
  return (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
}

function lit(x: number, y: number): string {
  const slope = x - CENTER + (y - CENTER);
  if (slope < -12) return 'l';
  if (slope > 10) return 'f';
  return 't';
}

function outline(raster: PixelRaster, mask: Mask): void {
  raster.each((x, y) => {
    if (!mask(x, y)) return undefined;
    const open = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ].some(([nx, ny]) => !mask(nx!, ny!));
    return open ? 'o' : undefined;
  });
}

function outlined(raster: PixelRaster, mask: Mask, paint: (x: number, y: number) => string): void {
  raster.each((x, y) => (mask(x, y) ? paint(x, y) : undefined));
  outline(raster, mask);
}

function coin(raster: PixelRaster): void {
  outlined(raster, disc(CENTER, CENTER, 11.4), (x, y) => {
    const distance = Math.hypot(x - CENTER, y - CENTER);
    const turn = (Math.atan2(y - CENTER, x - CENTER) + Math.PI) / (2 * Math.PI);
    if (distance > 8.4) return Math.floor(turn * 16) % 2 === 0 ? 'w' : x + y < 2 * CENTER ? 't' : 'f';
    if (distance > 7.2) return 'd';
    if (distance > 6.2) return Math.floor(turn * 24) % 2 === 0 ? 'l' : 'f';
    const slope = x - CENTER + (y - CENTER);
    return slope < -5 ? 'l' : slope > 4 ? 'f' : 't';
  });
  raster.rect(8, 8, 2, 1, 'w');
  raster.set(8, 9, 'w');
}

const BALL_FACE = [
  '...####...',
  '.########.',
  '.########.',
  '##########',
  '##########',
  '#########+',
  '#########+',
  '.#######+.',
  '.######++.',
  '...+++++..',
];

function disc(cx: number, cy: number, radius: number): Mask {
  return (x, y) => Math.hypot(x - cx, y - cy) <= radius;
}

function bag(raster: PixelRaster): void {
  for (let index = 0; index < 6; index += 1) {
    const cx = 5 + index * 2.8;
    outlined(raster, ellipse(cx, 7.8 - (index % 2), 2.4, 1.8), (x, y) => (x + y < cx + 7 ? 'y' : 'g'));
  }
  raster.set(7, 6, 'w');
  raster.set(15, 5, 'w');
  outlined(raster, (x, y) => roundedBox(2, 9, 21, 12)(x, y) || ellipse(CENTER, 9.5, 9.6, 2.5)(x, y), (x, y) => (y <= 9 ? 'l' : 't'));
  outlined(raster, roundedBox(2, 13, 21, 21), (x, y) => (y === 13 ? 'l' : y > 19 ? 'f' : (x + y) % 5 === 0 ? 'f' : 't'));
  raster.rect(2, 12, 20, 1, 'd');
  for (const x of [5, 18]) raster.rect(x, 9, 1, 13, 'h');
  outlined(raster, roundedBox(9, 11, 14, 16), (x, y) => (y < 13 ? 'y' : 'g'));
  raster.set(11, 13, 'o');
  raster.set(12, 13, 'o');
  raster.set(11, 14, 'o');
}

const LINE_BALL = ['.oooo.', 'owltto', 'olttfo', 'ottffo', 'otfffo', '.oooo.'];
const LINE_BALLS = 5;

function line(raster: PixelRaster): void {
  outlined(raster, roundedBox(0, 18, LINE_ICON_SIZE - 1, 20), (x, y) => (y === 18 ? 'l' : 'f'));
  for (let index = 0; index < LINE_BALLS; index += 1) {
    raster.pattern(index * 6, 11, LINE_BALL, { o: 'o', w: 'w', l: 'l', t: 't', f: 'f' });
  }
}

function ball(raster: PixelRaster): void {
  for (const { key, path } of ballLayers(DETAILED_ICON_SIZE, 0, 1)) {
    for (const match of path.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      raster.rect(Number(match[1]), Number(match[2]), Number(match[3]), 1, BALL_KEYS[key as Shade]);
    }
  }
  raster.pattern(7, 7, BALL_FACE, { '#': 'w', '+': 's' });
}

function roundedBox(x0: number, y0: number, x1: number, y1: number): Mask {
  return (x, y) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1 && !((x === x0 || x === x1) && (y === y0 || y === y1));
}

function halo(raster: PixelRaster, mask: Mask, paint: string | ((x: number, y: number) => string)): void {
  raster.each((x, y) => {
    if (mask(x, y)) return undefined;
    const near = [-1, 0, 1].some((dx) => [-1, 0, 1].some((dy) => mask(x + dx, y + dy)));
    return near ? 'o' : undefined;
  });
  raster.each((x, y) => (mask(x, y) ? (typeof paint === 'string' ? paint : paint(x, y)) : undefined));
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
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
}

function patternMask(x0: number, y0: number, rows: readonly string[]): Mask {
  return (x, y) => rows[y - y0]?.[x - x0] === '#';
}

const TICKET_CELLS = ['w.wmw', '.wmw.', 'wm.ww'];

function ticket(raster: PixelRaster): void {
  outlined(raster, roundedBox(1, 3, 22, 20), (x, y) => {
    if (x === 2 || y === 4) return 'l';
    if (x === 21 || y === 19) return 'd';
    if (x > 2 && x < 21 && y > 4 && y < 19) return 'o';
    return 't';
  });
  for (let x = 4; x <= 19; x += 3) {
    raster.set(x, 4, 'y');
    raster.set(x, 19, 'y');
  }
  for (const y of [8, 11, 14]) {
    raster.set(2, y, 'y');
    raster.set(21, y, 'y');
  }
  raster.rect(5, 6, 14, 2, 'g');
  raster.rect(5, 6, 14, 1, 'y');
  raster.set(11, 6, 'w');
  raster.set(12, 6, 'w');
  TICKET_CELLS.forEach((row, rowIndex) => {
    [...row].forEach((cell, column) => {
      const x = 5 + column * 3;
      const y = 9 + rowIndex * 3;
      if (cell === 'w') raster.rect(x, y, 2, 2, 'w');
      if (cell === 'm') {
        raster.rect(x, y, 2, 2, 't');
        raster.set(x, y, 'l');
      }
      if (cell === '.') raster.rect(x, y, 2, 2, 'd');
    });
  });
}

function winner(raster: PixelRaster): void {
  ticket(raster);
  halo(raster, star(17.5, 7.5, 7.2, 3), (x, y) => (x + y < 24 ? 'y' : x + y > 28 ? 'h' : 'g'));
  raster.set(16, 5, 'w');
}

const GEAR_TEETH = 8;

function settings(raster: PixelRaster): void {
  const gear: Mask = (x, y) => {
    const distance = Math.hypot(x - CENTER, y - CENTER);
    const tooth = Math.cos(GEAR_TEETH * Math.atan2(y - CENTER, x - CENTER)) > 0.15;
    return distance > 3.6 && (distance <= 8.2 || (tooth && distance <= 11.2));
  };
  outlined(raster, gear, lit);
  raster.each((x, y) => {
    const distance = Math.hypot(x - CENTER, y - CENTER);
    return distance > 5.2 && distance <= 6.2 && gear(x, y) ? 'f' : undefined;
  });
  raster.set(6, 7, 'w');
  raster.set(7, 6, 'w');
}

const BIG_Z = ['######', '######', '...##.', '..##..', '.##...', '######', '######'];
const SMALL_Z = ['####', '..#.', '.#..', '####'];

function rest(raster: PixelRaster): void {
  const crescent: Mask = (x, y) => disc(9, 14, 8.6)(x, y) && !disc(14.5, 9.5, 7.2)(x, y);
  outlined(raster, crescent, lit);
  halo(raster, patternMask(13, 9, SMALL_Z), 'w');
  halo(raster, patternMask(17, 1, BIG_Z), 'w');
}

const DRAW: Record<DetailedIconName, (raster: PixelRaster) => void> = { coin, bag, ball, ticket, winner, rest, settings, line };

const cache = new Map<DetailedIconName, PixelLayer[]>();

export function detailedIconLayers(name: DetailedIconName): PixelLayer[] {
  let layers = cache.get(name);
  if (!layers) {
    const size = detailedIconSize(name);
    const raster = new PixelRaster(size, size);
    DRAW[name](raster);
    layers = raster.layers();
    cache.set(name, layers);
  }
  return layers;
}
