import type { Worker } from 'tesseract.js';
import type { CardRecognizer, ReadingStage } from '../application/ports';
import { homography, project, rectQuad, type Quad } from '../domain/card-geometry';
import type { CellReading } from '../domain/card-reading';
import { COLUMNS, ROWS } from '../domain/paper-card';
import { blur, canvas, components, context2d, inkMask, luminance, scaledPixels, type Box, type Component, type Grey, type Mask } from './card-image';

const CELL = 120;
const MAX_PICTURE_SIDE = 2400;
const LINE_RUN_SHARE = 0.7;
const LINE_TOLERANCE = 1;
/** Ruling photographed faintly breaks up; runs bridge gaps this short. */
const LINE_GAP = 4;
const MIN_DIGIT_HEIGHT_SHARE = 0.18;
const MAX_DIGIT_HEIGHT_SHARE = 0.85;
const MAX_DIGIT_WIDTH_SHARE = 0.6;
const MIN_DIGIT_PIXELS = 50;
const MAX_NUMBER_WIDTH_SHARE = 1.1;
const DIGIT_GAP_SHARE = 0.8;
const MIN_DIGIT_ASPECT = 0.12;
/** Leftover corners of the ruling are sparse; digit strokes fill more of their box. */
const MIN_DIGIT_DENSITY = 0.15;
const DIGIT_HEIGHT = 40;
const DIGIT_PADDING = 20;
const LSTM_ONLY = 1;
const SINGLE_WORD = '8';

interface Ruled {
  readonly mask: Mask;
  /** Pixels that belonged to a vertical rule: numbers never span across them. */
  readonly walls: Uint8Array;
}

interface Written extends Box {
  readonly parts: Component[];
}

export class TesseractCardRecognizer implements CardRecognizer {
  private worker: Promise<Worker> | null = null;

  constructor(private readonly assetsUrl: string) {}

  async read(picture: ImageBitmap, corners: Quad, onStage: (stage: ReadingStage) => void): Promise<CellReading[][]> {
    onStage('preparing');
    const worker = await this.ready();
    onStage('reading');
    const grid = straighten(picture, corners);
    const ruled = eraseRules(inkMask(blur(grid), CELL / 2));
    const readings: CellReading[][] = Array.from({ length: ROWS }, () => Array.from({ length: COLUMNS }, () => ({ kind: 'blank' }) as CellReading));
    for (const written of numbersIn(ruled)) {
      const row = cellIndex((written.top + written.bottom) / 2, ROWS);
      const column = cellIndex((written.left + written.right) / 2, COLUMNS);
      readings[row]![column] = better(readings[row]![column]!, await readNumber(worker, written, grid.width));
    }
    return readings;
  }

  private ready(): Promise<Worker> {
    this.worker ??= this.start().catch((error: unknown) => {
      this.worker = null;
      throw error;
    });
    return this.worker;
  }

  private async start(): Promise<Worker> {
    const { createWorker } = await import('tesseract.js');
    const worker = await createWorker('eng', LSTM_ONLY, {
      workerPath: `${this.assetsUrl}worker.min.js`,
      corePath: this.assetsUrl,
      langPath: this.assetsUrl,
      workerBlobURL: false,
      gzip: true,
    });
    await worker.setParameters({
      tessedit_char_whitelist: '0123456789',
      tessedit_pageseg_mode: SINGLE_WORD as never,
      user_defined_dpi: '300',
    });
    return worker;
  }
}

function straighten(picture: ImageBitmap, corners: Quad): Grey {
  const source = scaledPixels(picture, MAX_PICTURE_SIDE);
  const width = COLUMNS * CELL;
  const height = ROWS * CELL;
  const scaled = corners.map((corner) => ({ x: corner.x * source.scale, y: corner.y * source.scale })) as unknown as Quad;
  const toSource = homography(rectQuad(width, height), scaled);
  const pixels = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const point = project(toSource, { x: x + 0.5, y: y + 0.5 });
      pixels[y * width + x] = sample(source.rgba, source.width, source.height, point.x - 0.5, point.y - 0.5);
    }
  }
  return { width, height, pixels };
}

function sample(rgba: Uint8ClampedArray, width: number, height: number, x: number, y: number): number {
  const left = Math.min(width - 1, Math.max(0, Math.floor(x)));
  const top = Math.min(height - 1, Math.max(0, Math.floor(y)));
  const right = Math.min(width - 1, left + 1);
  const bottom = Math.min(height - 1, top + 1);
  const across = Math.min(1, Math.max(0, x - left));
  const down = Math.min(1, Math.max(0, y - top));
  const upper = luminance(rgba, top * width + left) * (1 - across) + luminance(rgba, top * width + right) * across;
  const lower = luminance(rgba, bottom * width + left) * (1 - across) + luminance(rgba, bottom * width + right) * across;
  return upper * (1 - down) + lower * down;
}

/** Removes the card's ruling: ink runs far longer than a digit, allowing a slight slant. */
function eraseRules(mask: Mask): Ruled {
  const { width, height, ink } = mask;
  const minimum = CELL * LINE_RUN_SHARE;
  const rules = new Uint8Array(ink.length);
  const walls = new Uint8Array(ink.length);
  const inBand = (x: number, y: number, alongX: boolean) => {
    for (let offset = -LINE_TOLERANCE; offset <= LINE_TOLERANCE; offset += 1) {
      const bandX = alongX ? x : x + offset;
      const bandY = alongX ? y + offset : y;
      if (bandX >= 0 && bandX < width && bandY >= 0 && bandY < height && ink[bandY * width + bandX] === 1) {
        return true;
      }
    }
    return false;
  };
  const markRuns = (lines: number, length: number, alongX: boolean, target: Uint8Array[]) => {
    for (let line = 0; line < lines; line += 1) {
      let start = -1;
      let lastInk = -1;
      for (let step = 0; step <= length; step += 1) {
        const inked = step < length && inBand(alongX ? step : line, alongX ? line : step, alongX);
        if (inked && start < 0) {
          start = step;
        }
        if (inked) {
          lastInk = step;
          continue;
        }
        if (start >= 0 && (step === length || step - lastInk > LINE_GAP)) {
          if (lastInk + 1 - start >= minimum) {
            for (let run = start; run <= lastInk; run += 1) {
              const index = alongX ? line * width + run : run * width + line;
              target.forEach((marks) => (marks[index] = 1));
            }
          }
          start = -1;
        }
      }
    }
  };
  markRuns(height, width, true, [rules]);
  markRuns(width, height, false, [rules, walls]);
  const kept = ink.map((value, index) => (value === 1 && rules[index] === 0 ? 1 : 0));
  return { mask: { width, height, ink: kept }, walls };
}

function numbersIn(ruled: Ruled): Written[] {
  const digits = components(ruled.mask)
    .filter(looksLikeDigit)
    .sort((left, right) => left.left - right.left);
  const numbers: Written[] = [];
  for (const digit of digits) {
    const partner = numbers.find((written) => belongTogether(written, digit, ruled));
    if (partner === undefined) {
      numbers.push({ left: digit.left, top: digit.top, right: digit.right, bottom: digit.bottom, parts: [digit] });
    } else {
      numbers[numbers.indexOf(partner)] = {
        left: Math.min(partner.left, digit.left),
        top: Math.min(partner.top, digit.top),
        right: Math.max(partner.right, digit.right),
        bottom: Math.max(partner.bottom, digit.bottom),
        parts: [...partner.parts, digit],
      };
    }
  }
  return numbers;
}

function looksLikeDigit(component: Component): boolean {
  const height = component.bottom - component.top + 1;
  const width = component.right - component.left + 1;
  return (
    height >= CELL * MIN_DIGIT_HEIGHT_SHARE &&
    height <= CELL * MAX_DIGIT_HEIGHT_SHARE &&
    width <= CELL * MAX_DIGIT_WIDTH_SHARE &&
    width >= height * MIN_DIGIT_ASPECT &&
    component.pixels.length >= MIN_DIGIT_PIXELS &&
    component.pixels.length >= width * height * MIN_DIGIT_DENSITY
  );
}

function belongTogether(written: Written, digit: Component, ruled: Ruled): boolean {
  const overlap = Math.min(written.bottom, digit.bottom) - Math.max(written.top, digit.top);
  const shorter = Math.min(written.bottom - written.top, digit.bottom - digit.top);
  const gap = digit.left - written.right;
  const height = Math.max(written.bottom, digit.bottom) - Math.min(written.top, digit.top);
  return (
    overlap >= shorter / 2 &&
    gap <= height * DIGIT_GAP_SHARE &&
    Math.max(written.right, digit.right) - Math.min(written.left, digit.left) <= CELL * MAX_NUMBER_WIDTH_SHARE &&
    !wallBetween(ruled, written.right, digit.left, Math.max(written.top, digit.top), Math.min(written.bottom, digit.bottom))
  );
}

function wallBetween(ruled: Ruled, fromX: number, toX: number, fromY: number, toY: number): boolean {
  const width = ruled.mask.width;
  for (let y = fromY; y <= toY; y += 1) {
    for (let x = fromX + 1; x < toX; x += 1) {
      if (ruled.walls[y * width + x] === 1) {
        return true;
      }
    }
  }
  return false;
}

function cellIndex(position: number, count: number): number {
  return Math.min(count - 1, Math.max(0, Math.floor(position / CELL)));
}

function better(current: CellReading, next: CellReading): CellReading {
  if (current.kind !== 'number') {
    return next.kind === 'blank' ? current : next;
  }
  return next.kind === 'number' && next.confidence > current.confidence ? next : current;
}

async function readNumber(worker: Worker, written: Written, gridWidth: number): Promise<CellReading> {
  const { data } = await worker.recognize(numberImage(written, gridWidth));
  const text = data.text.replace(/\s/g, '');
  if (!/^\d{1,2}$/.test(text)) {
    return { kind: 'unreadable' };
  }
  return { kind: 'number', value: Number(text), confidence: data.confidence };
}

function numberImage(written: Written, gridWidth: number): OffscreenCanvas | HTMLCanvasElement {
  const boxWidth = written.right - written.left + 1;
  const boxHeight = written.bottom - written.top + 1;
  const inked = new Uint8Array(boxWidth * boxHeight);
  for (const part of written.parts) {
    for (const index of part.pixels) {
      const x = (index % gridWidth) - written.left;
      const y = Math.floor(index / gridWidth) - written.top;
      inked[y * boxWidth + x] = 1;
    }
  }
  const scale = DIGIT_HEIGHT / boxHeight;
  const width = Math.ceil(boxWidth * scale) + 2 * DIGIT_PADDING;
  const height = DIGIT_HEIGHT + 2 * DIGIT_PADDING;
  const target = canvas(width, height);
  const context = context2d(target);
  const image = context.createImageData(width, height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceX = Math.floor((x - DIGIT_PADDING) / scale);
      const sourceY = Math.floor((y - DIGIT_PADDING) / scale);
      const inside = sourceX >= 0 && sourceX < boxWidth && sourceY >= 0 && sourceY < boxHeight;
      const value = inside && inked[sourceY * boxWidth + sourceX] === 1 ? 0 : 255;
      const index = (y * width + x) * 4;
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return target;
}

