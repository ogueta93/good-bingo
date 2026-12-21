import { describe, expect, it } from 'vitest';
import { GridLocator } from '../../src/adapters/grid-locator';
import { TesseractCardRecognizer } from '../../src/adapters/tesseract-card-recognizer';
import { guideQuad, type Quad } from '../../src/domain/card-geometry';
import { proposeRows } from '../../src/domain/card-reading';
import { drawSampleCard, SAMPLE_ROWS } from '../../src/sandbox/scanner';

const CORNER_TOLERANCE = 12;

async function samplePicture(): Promise<{ picture: ImageBitmap; corners: Quad }> {
  const canvas = document.createElement('canvas');
  const corners = drawSampleCard(canvas);
  return { picture: await createImageBitmap(canvas), corners };
}

function expectCornersNear(found: Quad | null, expected: Quad) {
  expect(found).not.toBeNull();
  found!.forEach((corner, index) => {
    expect(Math.hypot(corner.x - expected[index]!.x, corner.y - expected[index]!.y)).toBeLessThan(CORNER_TOLERANCE);
  });
}

describe('scanning the drawn sample card', () => {
  it('finds the grid around the framing guide', async () => {
    const { picture, corners } = await samplePicture();

    expectCornersNear(new GridLocator().locate(picture, guideQuad(picture.width, picture.height)), corners);
  });

  it('finds the grid in a whole photo without a guide', async () => {
    const { picture, corners } = await samplePicture();

    expectCornersNear(new GridLocator().locate(picture, null), corners);
  });

  it('reads every number of the card', async () => {
    const { picture, corners } = await samplePicture();
    const stages: string[] = [];
    const recognizer = new TesseractCardRecognizer(new URL('/ocr/', location.origin).href);

    const readings = await recognizer.read(picture, corners, (stage) => stages.push(stage));

    expect(proposeRows(readings).rows).toEqual(SAMPLE_ROWS);
    expect(stages).toContain('reading');
  });
});
