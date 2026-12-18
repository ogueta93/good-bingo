import { ballLayers } from './ball-art';
import { digitRuns, digitsWidth, GLYPH_HEIGHT } from './pixel-digits';
import { PixelRaster, type PixelLayer } from './pixel-raster';

export const CELL = 17;
export const PITCH = CELL + 1;
export const COLUMNS = 10;
export const ROWS = 9;
const FRAME = 8;
const HEADER = 18;
const PADDING = 2;
const GRID_WIDTH = COLUMNS * PITCH + 1;
const GRID_HEIGHT = ROWS * PITCH + 1;

export const BOARD_WIDTH = FRAME + PADDING + GRID_WIDTH + PADDING + FRAME;
export const BOARD_HEIGHT = FRAME + HEADER + GRID_HEIGHT + PADDING + FRAME;
export const GRID_ORIGIN = { x: FRAME + PADDING + 1, y: FRAME + HEADER + 1 } as const;
export const BULB_PHASES = 3;

const LETTERS: Readonly<Record<string, readonly string[]>> = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

export interface Bulb {
  readonly x: number;
  readonly y: number;
  readonly phase: number;
}

export interface BoardCell {
  readonly number: number;
  readonly x: number;
  readonly y: number;
  readonly digits: string;
  readonly outline: string;
}

function paintCabinet(raster: PixelRaster): void {
  raster.rect(0, 0, BOARD_WIDTH, BOARD_HEIGHT, 'outline');
  raster.rect(1, 1, BOARD_WIDTH - 2, BOARD_HEIGHT - 2, 'cabinet');
  raster.rect(1, 1, BOARD_WIDTH - 2, 1, 'cabinetLight');
  raster.rect(1, 1, 1, BOARD_HEIGHT - 2, 'cabinetLight');
  raster.rect(1, BOARD_HEIGHT - 2, BOARD_WIDTH - 2, 1, 'cabinetShade');
  raster.rect(BOARD_WIDTH - 2, 1, 1, BOARD_HEIGHT - 2, 'cabinetShade');
  raster.rect(FRAME - 1, FRAME - 1, BOARD_WIDTH - 2 * FRAME + 2, BOARD_HEIGHT - 2 * FRAME + 2, 'trimShade');
  raster.rect(FRAME - 1, FRAME - 1, BOARD_WIDTH - 2 * FRAME + 1, 1, 'trim');
  raster.rect(FRAME - 1, FRAME - 1, 1, BOARD_HEIGHT - 2 * FRAME + 1, 'trim');
  raster.rect(FRAME, FRAME, BOARD_WIDTH - 2 * FRAME, HEADER - 1, 'sign');
  raster.rect(FRAME, FRAME + HEADER - 1, BOARD_WIDTH - 2 * FRAME, 1, 'trim');
  raster.rect(FRAME, FRAME + HEADER, BOARD_WIDTH - 2 * FRAME, BOARD_HEIGHT - 2 * FRAME - HEADER, 'panel');
}

function paintTitle(raster: PixelRaster): void {
  const scale = 2;
  const width = (5 * 5 + 4) * scale;
  const left = Math.floor((BOARD_WIDTH - width) / 2);
  const top = FRAME + 2;
  [...'BINGO'].forEach((letter, index) => {
    LETTERS[letter]!.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell !== '#') return;
        const px = left + index * 6 * scale + x * scale;
        const py = top + y * scale;
        raster.rect(px + 1, py + 1, scale, scale, 'titleShadow');
      });
    });
  });
  [...'BINGO'].forEach((letter, index) => {
    LETTERS[letter]!.forEach((row, y) => {
      [...row].forEach((cell, x) => {
        if (cell !== '#') return;
        raster.rect(left + index * 6 * scale + x * scale, top + y * scale, scale, scale, y < 2 ? 'titleLight' : 'title');
      });
    });
  });
  for (const side of [left - 14, left + width + 6]) {
    raster.pattern(side, top + 3, ['..#..', '.###.', '#####', '.###.', '..#..'], { '#': 'title' });
  }
}

function socket(): PixelLayer[] {
  const raster = new PixelRaster(CELL, CELL);
  const center = CELL / 2;
  raster.each((x, y) => {
    const dx = x + 0.5 - center;
    const dy = y + 0.5 - center;
    const distance = Math.hypot(dx, dy);
    if (distance > center - 0.5) return null;
    if (distance > center - 1.5) return dx + dy > 0 ? 'socketRim' : 'socketEdge';
    if (distance > center - 3 && dx + dy < -2) return 'socketShade';
    return 'socket';
  });
  return raster.layers();
}

function halo(): PixelLayer[] {
  const raster = new PixelRaster(CELL + 4, CELL + 4);
  const center = (CELL + 4) / 2;
  raster.each((x, y) => {
    const distance = Math.hypot(x + 0.5 - center, y + 0.5 - center);
    return distance > center - 0.5 ? null : distance > center - 2 ? 'halo' : null;
  });
  return raster.layers();
}

function bulbs(): Bulb[] {
  const result: Bulb[] = [];
  const inset = FRAME / 2 - 1;
  const right = BOARD_WIDTH - inset - 3;
  const bottom = BOARD_HEIGHT - inset - 3;
  const step = 8;
  const push = (x: number, y: number) => result.push({ x, y, phase: result.length % BULB_PHASES });
  for (let x = inset; x < right; x += step) push(x, inset);
  for (let y = inset; y < bottom; y += step) push(right, y);
  for (let x = right; x > inset; x -= step) push(x, bottom);
  for (let y = bottom; y > inset; y -= step) push(inset, y);
  return result;
}

function layer(paint: (raster: PixelRaster) => void): PixelLayer[] {
  const raster = new PixelRaster(BOARD_WIDTH, BOARD_HEIGHT);
  paint(raster);
  return raster.layers();
}

function digitCells(number: number): Set<string> {
  const text = String(number);
  const left = Math.floor((CELL - digitsWidth(text)) / 2);
  const top = Math.floor((CELL - GLYPH_HEIGHT) / 2);
  const cells = new Set<string>();
  for (const run of digitRuns(text)) {
    for (let x = run.x; x < run.x + run.width; x += 1) {
      cells.add(`${left + x},${top + run.y}`);
    }
  }
  return cells;
}

function pathOf(cells: Iterable<string>): string {
  return [...cells]
    .map((cell) => {
      const [x, y] = cell.split(',');
      return `M${x} ${y}h1v1h-1z`;
    })
    .join('');
}

function outlineOf(cells: Set<string>): Set<string> {
  const outline = new Set<string>();
  for (const cell of cells) {
    const [x, y] = cell.split(',').map(Number) as [number, number];
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) {
      const next = `${x + dx!},${y + dy!}`;
      if (!cells.has(next)) outline.add(next);
    }
  }
  return outline;
}

export const BOARD_CABINET = layer((raster) => {
  paintCabinet(raster);
  paintTitle(raster);
});

export const BOARD_BULBS = bulbs();
export const SOCKET = socket();
export const LIT_BALL = ballLayers(CELL, 0, 1);
export const HALO = halo();

export const BOARD_CELLS: readonly BoardCell[] = Array.from({ length: COLUMNS * ROWS }, (_, index) => ({
  number: index + 1,
  x: GRID_ORIGIN.x + (index % COLUMNS) * PITCH,
  y: GRID_ORIGIN.y + Math.floor(index / COLUMNS) * PITCH,
  ...numberPaths(index + 1),
}));

function numberPaths(number: number): { digits: string; outline: string } {
  const cells = digitCells(number);
  return { digits: pathOf(cells), outline: pathOf(outlineOf(cells)) };
}
