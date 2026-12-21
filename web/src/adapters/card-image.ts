export interface Grey {
  readonly width: number;
  readonly height: number;
  readonly pixels: Uint8ClampedArray;
}

export interface Mask {
  readonly width: number;
  readonly height: number;
  readonly ink: Uint8Array;
}

export interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Component extends Box {
  readonly pixels: readonly number[];
}

/** How much darker than its surroundings a pixel must be to count as ink. */
export const INK_DARKNESS = 0.18;

export function canvas(width: number, height: number): OffscreenCanvas | HTMLCanvasElement {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

export function context2d(target: OffscreenCanvas | HTMLCanvasElement): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  const context = target.getContext('2d', { willReadFrequently: true });
  if (context === null) {
    throw new Error('Canvas 2D is not available');
  }
  return context as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
}

export interface Scaled {
  readonly rgba: Uint8ClampedArray;
  readonly width: number;
  readonly height: number;
  readonly scale: number;
}

export function scaledPixels(picture: ImageBitmap, maxSide: number): Scaled {
  const scale = Math.min(1, maxSide / Math.max(picture.width, picture.height));
  const width = Math.round(picture.width * scale);
  const height = Math.round(picture.height * scale);
  const context = context2d(canvas(width, height));
  context.drawImage(picture, 0, 0, width, height);
  return { rgba: context.getImageData(0, 0, width, height).data, width, height, scale };
}

export function luminance(rgba: Uint8ClampedArray, index: number): number {
  return 0.299 * rgba[index * 4]! + 0.587 * rgba[index * 4 + 1]! + 0.114 * rgba[index * 4 + 2]!;
}

export function greyOf(scaled: Scaled): Grey {
  const pixels = new Uint8ClampedArray(scaled.width * scaled.height);
  for (let index = 0; index < pixels.length; index += 1) {
    pixels[index] = luminance(scaled.rgba, index);
  }
  return { width: scaled.width, height: scaled.height, pixels };
}

/** Softens screen moiré and sensor noise before thresholding. */
export function blur(grey: Grey): Grey {
  const { width, height, pixels } = grey;
  const softened = new Uint8ClampedArray(pixels.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let total = 0;
      let count = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            total += pixels[ny * width + nx]!;
            count += 1;
          }
        }
      }
      softened[y * width + x] = total / count;
    }
  }
  return { width, height, pixels: softened };
}

export function localMeans(grey: Grey, window: number): Float32Array {
  const { width, height, pixels } = grey;
  const sums = new Float64Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let row = 0;
    for (let x = 0; x < width; x += 1) {
      row += pixels[y * width + x]!;
      sums[(y + 1) * (width + 1) + x + 1] = sums[y * (width + 1) + x + 1]! + row;
    }
  }
  const half = Math.max(1, Math.round(window / 2));
  const means = new Float32Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - half);
    const bottom = Math.min(height, y + half + 1);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - half);
      const right = Math.min(width, x + half + 1);
      const total =
        sums[bottom * (width + 1) + right]! -
        sums[top * (width + 1) + right]! -
        sums[bottom * (width + 1) + left]! +
        sums[top * (width + 1) + left]!;
      means[y * width + x] = total / ((bottom - top) * (right - left));
    }
  }
  return means;
}

/** Marks pixels clearly darker than the mean of the window around them, so tinted cells and uneven light stay paper. */
export function inkMask(grey: Grey, window: number, darkness = INK_DARKNESS): Mask {
  const means = localMeans(grey, window);
  const ink = new Uint8Array(grey.pixels.length);
  grey.pixels.forEach((value, index) => {
    ink[index] = value < means[index]! * (1 - darkness) ? 1 : 0;
  });
  return { width: grey.width, height: grey.height, ink };
}

/** Joins strokes broken by a pixel or two, such as faint ruling. */
export function dilate(mask: Mask): Mask {
  const { width, height, ink } = mask;
  const grown = new Uint8Array(ink.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (ink[y * width + x] === 0) {
        continue;
      }
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
            grown[ny * width + nx] = 1;
          }
        }
      }
    }
  }
  return { width, height, ink: grown };
}

export function components(mask: Mask): Component[] {
  const { width, height, ink } = mask;
  const seen = new Uint8Array(ink.length);
  const found: Component[] = [];
  for (let start = 0; start < ink.length; start += 1) {
    if (ink[start] === 0 || seen[start] === 1) {
      continue;
    }
    const pixels: number[] = [];
    const stack = [start];
    seen[start] = 1;
    let left = width;
    let top = height;
    let right = -1;
    let bottom = -1;
    while (stack.length > 0) {
      const index = stack.pop()!;
      pixels.push(index);
      const x = index % width;
      const y = (index - x) / width;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
      const neighbours = [x > 0 ? index - 1 : -1, x < width - 1 ? index + 1 : -1, y > 0 ? index - width : -1, y < height - 1 ? index + width : -1];
      for (const next of neighbours) {
        if (next >= 0 && ink[next] === 1 && seen[next] === 0) {
          seen[next] = 1;
          stack.push(next);
        }
      }
    }
    found.push({ left, top, right, bottom, pixels });
  }
  return found;
}
