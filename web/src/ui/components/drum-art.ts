import { PixelRaster, type PixelLayer } from './pixel-raster';

export const DRUM_WIDTH = 80;
export const DRUM_HEIGHT = 96;
export const SPIN_FRAMES = 8;
export const BALL_SPRITE = ['  xxx  ', ' xhhxx ', 'xhxxxxx', 'xxxxxxx', 'xxxxxxd', ' xxxxd ', '  ddd  '];
const BALL_OFFSET = 3;

const CENTER_X = 40;
const CENTER_Y = 34;
const RADIUS = 26;
const LIGHT = normalize([-0.5, -0.6, 0.62]);
const KNOBS = [10, 70];
const CRANK_LENGTH = 13;
const LIGHT_COUNT = 17;
const LIGHTS_START = 4 + (72 - (LIGHT_COUNT * 4 - 2)) / 2;
const SPEEDS = [1, 2, 1, -1, 2, 1, -2, 1, 2, -1, 1];
const REST_POSITIONS: readonly [number, number][] = [
  [30, 54], [36, 55], [42, 55], [48, 54],
  [27, 49], [33, 49], [39, 49], [45, 49], [51, 49],
  [36, 44], [42, 44],
];
const LETTERS: Readonly<Record<string, readonly string[]>> = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  N: ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
};

export const EXIT_PATH = { start: [40, 58], drop: [40, 68], end: [80, 68] } as const;

function normalize([x, y, z]: number[]): [number, number, number] {
  const length = Math.hypot(x!, y!, z!);
  return [x! / length, y! / length, z! / length];
}

function distance(x: number, y: number): number {
  return Math.hypot(x + 0.5 - CENTER_X, y + 0.5 - CENTER_Y);
}

function glassShade(x: number, y: number): string {
  const nx = (x + 0.5 - CENTER_X) / RADIUS;
  const ny = (y + 0.5 - CENTER_Y) / RADIUS;
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const light = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
  if (light > 0.85) return 'glassLight';
  if (light > 0.4) return 'glass';
  if (light > 0.05) return 'glassShade';
  return 'glassDeep';
}

function paintBase(raster: PixelRaster): void {
  raster.rect(3, 74, 74, 22, 'outline');
  raster.rect(4, 75, 72, 20, 'base');
  raster.rect(4, 75, 72, 1, 'baseLight');
  raster.rect(4, 92, 72, 3, 'baseShade');
  raster.rect(20, 78, 40, 13, 'metalShade');
  raster.rect(21, 79, 38, 11, 'signBody');
  raster.rect(20, 78, 40, 1, 'metalLight');
  for (let index = 0; index < LIGHT_COUNT; index += 1) {
    raster.rect(LIGHTS_START + index * 4, 93, 2, 1, index % 2 === 0 ? 'lightA' : 'lightB');
  }
}

function paintSign(raster: PixelRaster): void {
  [...'BINGO'].forEach((letter, index) => {
    const x = 25 + index * 6;
    raster.pattern(x + 1, 82, LETTERS[letter]!, { '#': 'signShadow' });
    raster.pattern(x, 81, LETTERS[letter]!, { '#': 'signText' });
  });
}

function paintStand(raster: PixelRaster): void {
  for (const knob of KNOBS) {
    raster.rect(knob - 3, 38, 6, 36, 'outline');
    raster.rect(knob - 2, 38, 4, 36, 'metal');
    raster.rect(knob - 2, 38, 1, 36, 'metalLight');
    raster.rect(knob + 1, 38, 1, 36, 'metalShade');
  }
  raster.rect(36, 60, 9, 12, 'outline');
  raster.rect(37, 60, 7, 12, 'steel');
  raster.rect(37, 60, 1, 12, 'steelLight');
  raster.rect(43, 60, 1, 12, 'steelShade');
  raster.rect(36, 71, 44, 1, 'outline');
  raster.rect(36, 72, 44, 1, 'metalLight');
  raster.rect(36, 73, 44, 1, 'metalShade');
}

function paintGlass(raster: PixelRaster): void {
  raster.each((x, y) => {
    const d = distance(x, y);
    if (d <= RADIUS) return glassShade(x, y);
    if (d <= RADIUS + 3) return 'outline';
    return undefined;
  });
}

function paintFront(raster: PixelRaster): void {
  raster.each((x, y) => {
    const d = distance(x, y);
    const dx = x + 0.5 - CENTER_X;
    const dy = y + 0.5 - CENTER_Y;
    if (d > RADIUS && d <= RADIUS + 2) return dx + dy < 0 ? 'metalLight' : dx + dy > 14 ? 'metalShade' : 'metal';
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (d >= RADIUS - 6 && d <= RADIUS - 4.5 && angle > -165 && angle < -110) return 'glassShine';
    return undefined;
  });
  raster.rect(CENTER_X - 13, CENTER_Y - 15, 3, 2, 'glassShine');
  for (const knob of KNOBS) {
    raster.each((x, y) => {
      const d = Math.hypot(x + 0.5 - knob, y + 0.5 - CENTER_Y);
      if (d <= 3) return x + y < knob + CENTER_Y - 1 ? 'steelLight' : 'steel';
      if (d <= 4.2) return 'outline';
      return undefined;
    });
  }
}

function paintWires(raster: PixelRaster, turn: number): void {
  for (let wire = 0; wire < 3; wire += 1) {
    const phase = ((wire * 60 + turn * 60) * Math.PI) / 180;
    const squash = Math.cos(phase);
    for (let step = 0; step < 160; step += 1) {
      const t = (step / 160) * Math.PI * 2;
      const x = CENTER_X - 0.5 + (RADIUS - 1) * Math.cos(t);
      const y = CENTER_Y - 0.5 + (RADIUS - 1) * squash * Math.sin(t);
      if (distance(Math.round(x), Math.round(y)) < RADIUS - 0.5) {
        raster.set(x, y, 'wire');
      }
    }
  }
}

function paintBall(raster: PixelRaster, x: number, y: number, tone: number): void {
  raster.pattern(Math.round(x) - BALL_OFFSET, Math.round(y) - BALL_OFFSET, BALL_SPRITE, { x: `t${tone}`, h: `t${tone}l`, d: `t${tone}d` });
}

function paintCrank(raster: PixelRaster, angle: number): void {
  const [knob] = KNOBS;
  const x = knob! + CRANK_LENGTH * Math.cos(angle);
  const y = CENTER_Y + CRANK_LENGTH * Math.sin(angle);
  for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    raster.line(knob! + ox, CENTER_Y + oy, x + ox, y + oy, 'outline');
  }
  raster.line(knob!, CENTER_Y, x, y, 'steel');
  raster.rect(Math.round(x) - 3, Math.round(y) - 3, 7, 7, 'outline');
  raster.rect(Math.round(x) - 2, Math.round(y) - 2, 5, 5, 'knob');
  raster.rect(Math.round(x) - 2, Math.round(y) - 2, 2, 2, 'knobLight');
}

function moving(positions: readonly [number, number][], turn: number, crank: number): PixelLayer[] {
  const raster = new PixelRaster(DRUM_WIDTH, DRUM_HEIGHT);
  positions.forEach(([x, y], index) => paintBall(raster, x, y, index % 9));
  paintWires(raster, turn);
  paintCrank(raster, crank);
  return raster.layers();
}

function spinPositions(frame: number): [number, number][] {
  return SPEEDS.map((speed, index) => {
    const radius = 5 + ((index * 37) % 14);
    const angle = index * 1.9 + (frame * Math.PI * 2 * speed) / SPIN_FRAMES;
    return [CENTER_X + radius * Math.cos(angle), CENTER_Y + 3 + radius * 0.85 * Math.sin(angle)];
  });
}

function layer(paint: (raster: PixelRaster) => void): PixelLayer[] {
  const raster = new PixelRaster(DRUM_WIDTH, DRUM_HEIGHT);
  paint(raster);
  return raster.layers();
}

export const DRUM_BACK = layer((raster) => {
  paintBase(raster);
  paintStand(raster);
  paintGlass(raster);
});

export const DRUM_SIGN = layer(paintSign);

export const DRUM_FRONT = layer(paintFront);

export const DRUM_REST = moving(REST_POSITIONS, 0.25, (-2 * Math.PI) / 3);

export const DRUM_FRAMES: readonly PixelLayer[][] = Array.from({ length: SPIN_FRAMES }, (_, frame) =>
  moving(spinPositions(frame), frame / SPIN_FRAMES, -Math.PI / 2 + (frame * Math.PI * 2) / SPIN_FRAMES),
);
