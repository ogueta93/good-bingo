import type { Camera, CardRecognizer } from '../application/ports';
import type { Point, Quad } from '../domain/card-geometry';
import type { CellReading } from '../domain/card-reading';
import { COLUMNS, columnOf, ROWS } from '../domain/paper-card';
import type { ScanPreset } from '../ui/services';

export type ScannerStart = 'camera' | 'adjust' | 'read';
export type ScriptedReader = 'clean' | 'toCheck' | 'endless' | 'failing' | 'real';

export interface SandboxScanner {
  readonly start: ScannerStart;
  readonly reader: ScriptedReader;
}

export const SAMPLE_ROWS: readonly (readonly number[])[] = [
  [3, 25, 41, 60, 88],
  [7, 12, 33, 54, 72],
  [19, 28, 47, 66, 90],
];

const PICTURE_WIDTH = 1600;
const PICTURE_HEIGHT = 1200;
const CELL = 130;
const PADDING = 36;
const HEADER = 96;
const BLANK_COLOURS = ['#f6c5d8', '#cfe2f6', '#f8e3a8'];

export function drawSampleCard(target: HTMLCanvasElement, jitter = 0): Quad {
  target.width = PICTURE_WIDTH;
  target.height = PICTURE_HEIGHT;
  const context = target.getContext('2d')!;
  const table = context.createLinearGradient(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);
  table.addColorStop(0, '#3b2a1e');
  table.addColorStop(1, '#1d140d');
  context.fillStyle = table;
  context.fillRect(0, 0, PICTURE_WIDTH, PICTURE_HEIGHT);

  const gridWidth = COLUMNS * CELL;
  const gridHeight = ROWS * CELL;
  const cardWidth = gridWidth + 2 * PADDING;
  const cardHeight = gridHeight + HEADER + 2 * PADDING;
  const transform = new DOMMatrix()
    .translate(PICTURE_WIDTH / 2 + jitter, PICTURE_HEIGHT / 2 + 30)
    .rotate(-5)
    .skewX(4)
    .translate(-cardWidth / 2, -cardHeight / 2);
  context.setTransform(transform);

  context.fillStyle = '#fbf8ef';
  context.shadowColor = 'rgb(0 0 0 / 50%)';
  context.shadowBlur = 30;
  context.fillRect(0, 0, cardWidth, cardHeight);
  context.shadowBlur = 0;
  context.fillStyle = '#7a1f3d';
  context.font = 'bold 44px sans-serif';
  context.textBaseline = 'middle';
  context.fillText('BINGO · SERIE 0417', PADDING, PADDING + HEADER / 2 - 6);
  context.textAlign = 'right';
  context.fillText('Nº 042', cardWidth - PADDING, PADDING + HEADER / 2 - 6);

  const top = PADDING + HEADER;
  const numbers = new Map(SAMPLE_ROWS.flatMap((row, rowIndex) => row.map((number) => [`${rowIndex}-${columnOf(number)}`, number] as const)));
  context.textAlign = 'center';
  context.font = 'bold 84px sans-serif';
  for (let row = 0; row < ROWS; row += 1) {
    for (let column = 0; column < COLUMNS; column += 1) {
      const x = PADDING + column * CELL;
      const y = top + row * CELL;
      const number = numbers.get(`${row}-${column}`);
      if (number === undefined) {
        context.fillStyle = BLANK_COLOURS[(row + column) % BLANK_COLOURS.length]!;
        context.fillRect(x, y, CELL, CELL);
      } else {
        context.fillStyle = '#141414';
        context.fillText(String(number), x + CELL / 2, y + CELL / 2 + 4);
      }
    }
  }
  context.strokeStyle = '#2a2a2a';
  context.lineWidth = 4;
  for (let column = 0; column <= COLUMNS; column += 1) {
    context.beginPath();
    context.moveTo(PADDING + column * CELL, top);
    context.lineTo(PADDING + column * CELL, top + gridHeight);
    context.stroke();
  }
  for (let row = 0; row <= ROWS; row += 1) {
    context.beginPath();
    context.moveTo(PADDING, top + row * CELL);
    context.lineTo(PADDING + gridWidth, top + row * CELL);
    context.stroke();
  }
  context.setTransform(1, 0, 0, 1, 0, 0);

  const corner = (x: number, y: number): Point => {
    const point = transform.transformPoint(new DOMPoint(x, y));
    return { x: point.x, y: point.y };
  };
  return [
    corner(PADDING, top),
    corner(PADDING + gridWidth, top),
    corner(PADDING + gridWidth, top + gridHeight),
    corner(PADDING, top + gridHeight),
  ];
}

export function sampleCamera(): Camera {
  return {
    available: true,
    open: () => {
      const target = document.createElement('canvas');
      drawSampleCard(target);
      const stream = target.captureStream(10);
      let frame = 0;
      const timer = window.setInterval(() => {
        if (stream.getVideoTracks().every((track) => track.readyState === 'ended')) {
          window.clearInterval(timer);
          return;
        }
        frame += 1;
        drawSampleCard(target, Math.sin(frame / 4) * 6);
      }, 100);
      return Promise.resolve(stream);
    },
  };
}

function sampleReadings(adjust: (row: number, column: number, number: number) => CellReading): CellReading[][] {
  return Array.from({ length: ROWS }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, column): CellReading => {
      const number = SAMPLE_ROWS[row]!.find((value) => columnOf(value) === column);
      return number === undefined ? { kind: 'blank' } : adjust(row, column, number);
    }),
  );
}

function scriptedRecognizer(result: () => Promise<CellReading[][]>): CardRecognizer {
  return {
    read: async (_picture, _corners, onStage) => {
      onStage('preparing');
      await wait(1200);
      onStage('reading');
      await wait(1200);
      return result();
    },
  };
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

export function sandboxRecognizer(reader: ScriptedReader, real: CardRecognizer): CardRecognizer {
  switch (reader) {
    case 'real':
      return real;
    case 'clean':
      return scriptedRecognizer(async () => sampleReadings((_row, _column, value) => ({ kind: 'number', value, confidence: 93 })));
    case 'toCheck':
      return scriptedRecognizer(async () =>
        sampleReadings((row, column, value) => {
          if (row === 0 && column === 2) {
            return { kind: 'number', value: 26, confidence: 41 };
          }
          if (row === 2 && column === 4) {
            return { kind: 'unreadable' };
          }
          if (row === 1 && column === 3) {
            return { kind: 'number', value: 83, confidence: 88 };
          }
          return { kind: 'number', value, confidence: 93 };
        }),
      );
    case 'endless':
      return scriptedRecognizer(() => new Promise(() => {}));
    case 'failing':
      return scriptedRecognizer(() => Promise.reject(new Error('Sandbox reader failed')));
  }
}

export function samplePreset(player: number, start: ScannerStart): ScanPreset {
  if (start === 'camera') {
    return { player, opened: false };
  }
  const target = document.createElement('canvas');
  const corners = drawSampleCard(target);
  return {
    player,
    picture: () => createImageBitmap(target),
    corners: start === 'read' ? corners : undefined,
    read: start === 'read',
    opened: false,
  };
}
