import { ballLayers } from './ball-art';
import { digitRuns, digitsWidth, GLYPH_HEIGHT } from './pixel-digits';
import { PixelRaster, type PixelLayer } from './pixel-raster';

export const CELL = 23;
export const PITCH = CELL + 1;
export const BULB_PHASES = 3;
const BULB_STEP = 8;
const TOTAL_NUMBERS = 90;
const FRAME = 8;
const HEADER = 18;
const PADDING = 2;

interface Size {
  readonly width: number;
  readonly height: number;
}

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

export interface BoardArt extends Size {
  readonly cabinet: PixelLayer[];
  readonly bulbs: Bulb[];
  readonly cells: readonly BoardCell[];
}

export interface BoardCell {
  readonly number: number;
  readonly x: number;
  readonly y: number;
  readonly digits: string;
  readonly outline: string;
}

function paintCabinet(raster: PixelRaster, { width, height }: Size): void {
  raster.rect(0, 0, width, height, 'outline');
  raster.rect(1, 1, width - 2, height - 2, 'cabinet');
  raster.rect(1, 1, width - 2, 1, 'cabinetLight');
  raster.rect(1, 1, 1, height - 2, 'cabinetLight');
  raster.rect(1, height - 2, width - 2, 1, 'cabinetShade');
  raster.rect(width - 2, 1, 1, height - 2, 'cabinetShade');
  raster.rect(FRAME - 1, FRAME - 1, width - 2 * FRAME + 2, height - 2 * FRAME + 2, 'trimShade');
  raster.rect(FRAME - 1, FRAME - 1, width - 2 * FRAME + 1, 1, 'trim');
  raster.rect(FRAME - 1, FRAME - 1, 1, height - 2 * FRAME + 1, 'trim');
  raster.rect(FRAME, FRAME, width - 2 * FRAME, HEADER - 1, 'sign');
  raster.rect(FRAME, FRAME + HEADER - 1, width - 2 * FRAME, 1, 'trim');
  raster.rect(FRAME, FRAME + HEADER, width - 2 * FRAME, height - 2 * FRAME - HEADER, 'panel');
}

function paintTitle(raster: PixelRaster, board: Size): void {
  const scale = 2;
  const width = (5 * 5 + 4) * scale;
  const left = Math.floor((board.width - width) / 2);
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

function bulbs({ width, height }: Size): Bulb[] {
  const result: Bulb[] = [];
  const inset = FRAME / 2 - 1;
  const right = width - inset - 3;
  const bottom = height - inset - 3;
  const push = (x: number, y: number) => result.push({ x, y, phase: result.length % BULB_PHASES });
  const side = (from: [number, number], to: [number, number]) => {
    const length = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
    const count = Math.max(1, Math.round(length / BULB_STEP));
    for (let index = 0; index < count; index += 1) {
      push(
        Math.round(from[0] + ((to[0] - from[0]) * index) / count),
        Math.round(from[1] + ((to[1] - from[1]) * index) / count),
      );
    }
  };
  side([inset, inset], [right, inset]);
  side([right, inset], [right, bottom]);
  side([right, bottom], [inset, bottom]);
  side([inset, bottom], [inset, inset]);
  return result;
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

export const SOCKET = socket();
export const LIT_BALL = ballLayers(CELL, 0, 1);
export const HALO = halo();

const arts = new Map<number, BoardArt>();

export function boardArt(columns: number): BoardArt {
  let art = arts.get(columns);
  if (!art) {
    art = drawBoard(columns);
    arts.set(columns, art);
  }
  return art;
}

const BOARD_COLUMN_CHOICES = [9, 10, 15, 18] as const;

function boardSize(columns: number): { width: number; height: number } {
  const rows = Math.ceil(TOTAL_NUMBERS / columns);
  return {
    width: FRAME + PADDING + columns * PITCH + 1 + PADDING + FRAME,
    height: FRAME + HEADER + rows * PITCH + 1 + PADDING + FRAME,
  };
}

export function bestBoardColumns(space: { width: number; height: number }): number {
  const scaleOf = (columns: number) => {
    const size = boardSize(columns);
    return Math.min(space.width / size.width, space.height / size.height);
  };
  return BOARD_COLUMN_CHOICES.reduce((best, columns) => (scaleOf(columns) > scaleOf(best) ? columns : best));
}

function drawBoard(columns: number): BoardArt {
  const size = boardSize(columns);
  const origin = { x: FRAME + PADDING + 1, y: FRAME + HEADER + 1 };
  const raster = new PixelRaster(size.width, size.height);
  paintCabinet(raster, size);
  paintTitle(raster, size);
  return {
    ...size,
    cabinet: raster.layers(),
    bulbs: bulbs(size),
    cells: Array.from({ length: TOTAL_NUMBERS }, (_, index) => ({
      number: index + 1,
      x: origin.x + (index % columns) * PITCH,
      y: origin.y + Math.floor(index / columns) * PITCH,
      ...numberPaths(index + 1),
    })),
  };
}

function numberPaths(number: number): { digits: string; outline: string } {
  const cells = digitCells(number);
  return { digits: pathOf(cells), outline: pathOf(outlineOf(cells)) };
}
