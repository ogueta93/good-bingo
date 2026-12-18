import { PixelRaster, type PixelLayer } from './pixel-raster';

export type Shade = 'edge' | 'deep' | 'shadow' | 'base' | 'light' | 'shine' | 'face' | 'faceShadow';

const LIGHT = normalize([-0.5, -0.6, 0.62]);

function normalize([x, y, z]: number[]): [number, number, number] {
  const length = Math.hypot(x!, y!, z!);
  return [x! / length, y! / length, z! / length];
}

export function ballLayers(grid: number, faceRadius: number, edge = 1.5): PixelLayer[] {
  const center = grid / 2;
  const radius = center - edge;
  const raster = new PixelRaster(grid, grid);
  raster.each((column, row): Shade | null => {
    const dx = column + 0.5 - center;
    const dy = row + 0.5 - center;
    const distance = Math.hypot(dx, dy);
    if (distance > radius) return null;
    if (distance > radius - edge) return 'edge';
    if (distance <= faceRadius) {
      return distance > faceRadius - 1.5 && dx + dy > faceRadius * 0.36 ? 'faceShadow' : 'face';
    }
    const nx = dx / radius;
    const ny = dy / radius;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const light = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    if (light > 0.97) return 'shine';
    if (light > 0.8) return 'light';
    if (light > 0.35) return 'base';
    if (light > 0) return 'shadow';
    return 'deep';
  });
  return raster.layers();
}

export const BALL_GRID = 48;
export const FACE_RADIUS = 11;
export const BALL_SHADES: readonly { shade: Shade; path: string }[] = ballLayers(BALL_GRID, FACE_RADIUS).map(
  ({ key, path }) => ({ shade: key as Shade, path }),
);
