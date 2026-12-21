import { describe, expect, it } from 'vitest';
import {
  gridSegments,
  guideQuad,
  homography,
  project,
  rectQuad,
  type Point,
  type Quad,
} from '../../src/domain/card-geometry';

const TILTED: Quad = [
  { x: 40, y: 30 },
  { x: 410, y: 60 },
  { x: 380, y: 230 },
  { x: 20, y: 190 },
];

function expectNear(actual: Point, expected: Point) {
  expect(actual.x).toBeCloseTo(expected.x, 6);
  expect(actual.y).toBeCloseTo(expected.y, 6);
}

describe('card geometry', () => {
  it('maps each corner onto its target', () => {
    const transform = homography(rectQuad(9, 3), TILTED);

    rectQuad(9, 3).forEach((corner, index) => expectNear(project(transform, corner), TILTED[index]!));
  });

  it('maps a rectangle onto a scaled rectangle linearly', () => {
    const transform = homography(rectQuad(9, 3), rectQuad(900, 300));

    expectNear(project(transform, { x: 4.5, y: 1 }), { x: 450, y: 100 });
  });

  it('undoes itself with the inverse mapping', () => {
    const forward = homography(rectQuad(9, 3), TILTED);
    const back = homography(TILTED, rectQuad(9, 3));
    const point = { x: 2.3, y: 1.7 };

    expectNear(project(back, project(forward, point)), point);
  });

  it('draws ten column lines and four row lines through the corners', () => {
    const segments = gridSegments(TILTED);

    expect(segments).toHaveLength(14);
    expectNear(segments[0]!.from, TILTED[0]);
    expectNear(segments[0]!.to, TILTED[3]);
    expectNear(segments[9]!.from, TILTED[1]);
    expectNear(segments[9]!.to, TILTED[2]);
    expectNear(segments[10]!.from, TILTED[0]);
    expectNear(segments[13]!.to, TILTED[2]);
  });

  it('centres a guide with the card proportions', () => {
    const [topLeft, topRight, bottomRight] = guideQuad(1000, 1000);
    const width = topRight.x - topLeft.x;
    const height = bottomRight.y - topRight.y;

    expect(width / height).toBeCloseTo(3);
    expect(topLeft.x).toBeCloseTo(1000 - topRight.x);
    expect(topLeft.y).toBeCloseTo(1000 - bottomRight.y);
  });

  it('fits the guide to the height of a landscape picture', () => {
    const [topLeft, , bottomRight] = guideQuad(1600, 300);

    expect(bottomRight.y - topLeft.y).toBeCloseTo(240);
  });
});
