interface Area {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type TextRegion = Area & ({ readonly sample: number } | { readonly from: { readonly x: number; readonly y: number } });

export interface PixelImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

const CHANNELS = 4;

export function eraseText(image: PixelImage, regions: readonly TextRegion[]): void {
  for (const region of regions) {
    for (let y = region.y; y < region.y + region.height; y++) {
      const plate = 'sample' in region ? offset(image, region.sample, y) : offset(image, region.from.x, region.from.y);
      for (let x = region.x; x < region.x + region.width; x++) {
        image.data.copyWithin(offset(image, x, y), plate, plate + CHANNELS);
      }
    }
  }
}

function offset(image: PixelImage, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) {
    throw new RangeError(`pixel ${x},${y} is outside a ${image.width}×${image.height} image`);
  }
  return (y * image.width + x) * CHANNELS;
}
