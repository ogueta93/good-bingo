import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import type { Plugin } from 'vite';
import { eraseText, type TextRegion } from './kit-text-eraser.ts';

export interface Crop {
  readonly suffix: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface PieceGroup {
  readonly pieces: readonly string[];
  readonly regions: readonly TextRegion[];
  readonly crops?: readonly Crop[];
}

interface Options {
  readonly kitFolder: string;
  readonly outFolder: string;
}

const REGIONS_FILE = fileURLToPath(new URL('./kit-text-regions.json', import.meta.url));
const MANIFEST = 'manifest.json';

export function kitPieces({ kitFolder, outFolder }: Options): Plugin {
  const derive = () => {
    if (existsSync(join(kitFolder, 'Sprites'))) {
      derivePieces(kitFolder, outFolder, readGroups());
    }
  };
  return {
    name: 'good-bingo:kit-pieces',
    buildStart: derive,
    configureServer(server) {
      server.watcher.add(REGIONS_FILE);
      server.watcher.on('change', (file) => {
        if (file === REGIONS_FILE) {
          derive();
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
  };
}

function readGroups(): PieceGroup[] {
  return JSON.parse(readFileSync(REGIONS_FILE, 'utf8')) as PieceGroup[];
}

export function derivePieces(kitFolder: string, outFolder: string, groups: readonly PieceGroup[]): string[] {
  mkdirSync(outFolder, { recursive: true });
  const manifestPath = join(outFolder, MANIFEST);
  const previous: Record<string, string> = existsSync(manifestPath)
    ? (JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, string>)
    : {};
  const current: Record<string, string> = {};
  const derived: string[] = [];

  for (const group of groups) {
    for (const piece of group.pieces) {
      const source = join(kitFolder, 'Sprites', `${piece}.png`);
      const fingerprint = fingerprintOf(source, group);
      current[piece] = fingerprint;
      const target = join(outFolder, `${piece}.png`);
      if (previous[piece] === fingerprint && existsSync(target)) {
        continue;
      }
      const image = PNG.sync.read(readFileSync(source));
      eraseText(image, group.regions);
      writeFileSync(target, PNG.sync.write(image));
      for (const crop of group.crops ?? []) {
        writeFileSync(join(outFolder, `${piece}${crop.suffix}.png`), PNG.sync.write(cropped(image, crop)));
      }
      derived.push(piece);
    }
  }

  writeFileSync(manifestPath, JSON.stringify(current, null, 2));
  return derived;
}

function fingerprintOf(source: string, group: PieceGroup): string {
  const { size, mtimeMs } = statSync(source);
  return createHash('sha256')
    .update(`${size}:${mtimeMs}:${JSON.stringify(group.regions)}:${JSON.stringify(group.crops ?? [])}`)
    .digest('hex');
}

function cropped(image: PNG, crop: Crop): PNG {
  const part = new PNG({ width: crop.width, height: crop.height });
  PNG.bitblt(image, part, crop.x, crop.y, crop.width, crop.height, 0, 0);
  return part;
}
