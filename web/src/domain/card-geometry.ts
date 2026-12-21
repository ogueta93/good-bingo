import { COLUMNS, ROWS } from './paper-card';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Corners in order: top left, top right, bottom right, bottom left. */
export type Quad = readonly [Point, Point, Point, Point];

export type Homography = readonly number[];

export interface Segment {
  readonly from: Point;
  readonly to: Point;
}

const GRID_ASPECT = COLUMNS / ROWS;
const GUIDE_WIDTH_SHARE = 0.9;
const GUIDE_HEIGHT_SHARE = 0.8;

export function rectQuad(width: number, height: number): Quad {
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
}

export function guideQuad(width: number, height: number): Quad {
  const guideWidth = Math.min(width * GUIDE_WIDTH_SHARE, height * GUIDE_HEIGHT_SHARE * GRID_ASPECT);
  const guideHeight = guideWidth / GRID_ASPECT;
  const left = (width - guideWidth) / 2;
  const top = (height - guideHeight) / 2;
  return [
    { x: left, y: top },
    { x: left + guideWidth, y: top },
    { x: left + guideWidth, y: top + guideHeight },
    { x: left, y: top + guideHeight },
  ];
}

export function homography(from: Quad, to: Quad): Homography {
  const matrix: number[][] = [];
  from.forEach((source, index) => {
    const target = to[index]!;
    matrix.push([source.x, source.y, 1, 0, 0, 0, -source.x * target.x, -source.y * target.x, target.x]);
    matrix.push([0, 0, 0, source.x, source.y, 1, -source.x * target.y, -source.y * target.y, target.y]);
  });
  return [...solve(matrix), 1];
}

export function project(transform: Homography, point: Point): Point {
  const [a, b, c, d, e, f, g, h, i] = transform as [number, number, number, number, number, number, number, number, number];
  const w = g * point.x + h * point.y + i;
  return { x: (a * point.x + b * point.y + c) / w, y: (d * point.x + e * point.y + f) / w };
}

export function gridSegments(corners: Quad): Segment[] {
  const toCorners = homography(rectQuad(COLUMNS, ROWS), corners);
  const columns = Array.from({ length: COLUMNS + 1 }, (_, column) => ({
    from: project(toCorners, { x: column, y: 0 }),
    to: project(toCorners, { x: column, y: ROWS }),
  }));
  const rows = Array.from({ length: ROWS + 1 }, (_, row) => ({
    from: project(toCorners, { x: 0, y: row }),
    to: project(toCorners, { x: COLUMNS, y: row }),
  }));
  return [...columns, ...rows];
}

function solve(rows: number[][]): number[] {
  const size = rows.length;
  for (let pivot = 0; pivot < size; pivot += 1) {
    let best = pivot;
    for (let row = pivot + 1; row < size; row += 1) {
      if (Math.abs(rows[row]![pivot]!) > Math.abs(rows[best]![pivot]!)) {
        best = row;
      }
    }
    [rows[pivot], rows[best]] = [rows[best]!, rows[pivot]!];
    const lead = rows[pivot]!;
    for (let row = 0; row < size; row += 1) {
      if (row === pivot) {
        continue;
      }
      const current = rows[row]!;
      const factor = current[pivot]! / lead[pivot]!;
      for (let column = pivot; column <= size; column += 1) {
        current[column] = current[column]! - factor * lead[column]!;
      }
    }
  }
  return rows.map((row, index) => row[size]! / row[index]!);
}
