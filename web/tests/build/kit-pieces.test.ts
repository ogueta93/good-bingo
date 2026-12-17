// @vitest-environment node
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import type { Plugin } from 'vite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { derivePieces, kitPieces, type PieceGroup } from '../../build/kit-pieces';
import { eraseText, type PixelImage } from '../../build/kit-text-eraser';

type Rgba = readonly [number, number, number, number];

const PLATE: Rgba = [62, 137, 72, 255];
const SHADE: Rgba = [38, 92, 66, 255];
const TEXT: Rgba = [255, 255, 255, 255];
const EDGE: Rgba = [24, 20, 37, 255];

function image(width: number, height: number, paint: (x: number, y: number) => Rgba): PixelImage {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set(paint(x, y), (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

function pixel(picture: PixelImage, x: number, y: number): Rgba {
  const at = (y * picture.width + x) * 4;
  return [...picture.data.subarray(at, at + 4)] as unknown as Rgba;
}

function plateWithText(x: number, y: number): Rgba {
  if (x === 0 || x === 7) return EDGE;
  if (x >= 3 && x <= 5 && y >= 1 && y <= 2) return TEXT;
  return y < 2 ? PLATE : SHADE;
}

describe('eraseText', () => {
  it('fills each row of a region from its sample column', () => {
    const plate = image(8, 4, plateWithText);
    eraseText(plate, [{ x: 3, y: 1, width: 3, height: 2, sample: 2 }]);

    expect(pixel(plate, 4, 1)).toEqual(PLATE);
    expect(pixel(plate, 4, 2)).toEqual(SHADE);
    expect(pixel(plate, 5, 2)).toEqual(SHADE);
  });

  it('copies a single pixel into a region from a given point', () => {
    const plate = image(8, 4, plateWithText);
    eraseText(plate, [{ x: 3, y: 1, width: 1, height: 1, from: { x: 0, y: 0 } }]);

    expect(pixel(plate, 3, 1)).toEqual(EDGE);
    expect(pixel(plate, 4, 1)).toEqual(TEXT);
  });

  it('leaves every pixel outside the regions untouched', () => {
    const plate = image(8, 4, plateWithText);
    const before = image(8, 4, plateWithText);
    eraseText(plate, [{ x: 3, y: 1, width: 3, height: 2, sample: 2 }]);

    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 8; x++) {
        if (!(x >= 3 && x <= 5 && y >= 1 && y <= 2)) {
          expect(pixel(plate, x, y)).toEqual(pixel(before, x, y));
        }
      }
    }
  });

  it('rejects a region outside the image', () => {
    expect(() => eraseText(image(8, 4, plateWithText), [{ x: 6, y: 1, width: 3, height: 1, sample: 2 }])).toThrow(
      RangeError,
    );
  });
});

describe('derivePieces', () => {
  const GROUPS: PieceGroup[] = [
    {
      pieces: ['btn_test', 'btn_test_hover'],
      regions: [{ x: 3, y: 1, width: 3, height: 2, sample: 2 }],
      crops: [{ suffix: '_top', x: 0, y: 0, width: 8, height: 2 }],
    },
  ];
  let kit: string;
  let out: string;

  function writeSprite(name: string) {
    const picture = image(8, 4, plateWithText);
    const png = new PNG({ width: picture.width, height: picture.height });
    png.data = Buffer.from(picture.data);
    writeFileSync(join(kit, 'Sprites', `${name}.png`), PNG.sync.write(png));
  }

  function readOutput(name: string): PixelImage {
    const png = PNG.sync.read(readFileSync(join(out, `${name}.png`)));
    return { width: png.width, height: png.height, data: new Uint8Array(png.data) };
  }

  beforeEach(() => {
    const root = mkdtempSync(join(tmpdir(), 'kit-pieces-'));
    kit = join(root, 'kit');
    out = join(root, 'out');
    mkdirSync(join(kit, 'Sprites'), { recursive: true });
    writeSprite('btn_test');
    writeSprite('btn_test_hover');
  });

  afterEach(() => {
    rmSync(join(kit, '..'), { recursive: true, force: true });
  });

  it('writes each piece without its text, plus its crops, at native size', () => {
    expect(derivePieces(kit, out, GROUPS)).toEqual(['btn_test', 'btn_test_hover']);

    const piece = readOutput('btn_test');
    expect([piece.width, piece.height]).toEqual([8, 4]);
    expect(pixel(piece, 4, 1)).toEqual(PLATE);
    expect(pixel(piece, 0, 1)).toEqual(EDGE);
    const top = readOutput('btn_test_top');
    expect([top.width, top.height]).toEqual([8, 2]);
    expect(pixel(top, 4, 1)).toEqual(PLATE);
  });

  it('regenerates only the pieces whose source changed', () => {
    derivePieces(kit, out, GROUPS);
    expect(derivePieces(kit, out, GROUPS)).toEqual([]);

    utimesSync(join(kit, 'Sprites', 'btn_test_hover.png'), new Date(), new Date(Date.now() + 60_000));
    expect(derivePieces(kit, out, GROUPS)).toEqual(['btn_test_hover']);
  });

  it('regenerates every piece of a group when its regions change', () => {
    derivePieces(kit, out, GROUPS);
    const moved: PieceGroup[] = [{ ...GROUPS[0]!, regions: [{ x: 3, y: 1, width: 3, height: 2, sample: 1 }] }];

    expect(derivePieces(kit, out, moved)).toEqual(['btn_test', 'btn_test_hover']);
  });

  it('writes nothing when the kit is absent', () => {
    const plugin = kitPieces({ kitFolder: join(kit, '..', 'missing'), outFolder: out }) as Plugin & {
      buildStart: () => void;
    };
    plugin.buildStart();

    expect(existsSync(out) ? readdirSync(out) : []).toEqual([]);
  });
});
