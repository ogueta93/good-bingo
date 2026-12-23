import type { CardLocator } from '../application/ports';
import { homography, project, rectQuad, type Point, type Quad } from '../domain/card-geometry';
import { COLUMNS, ROWS } from '../domain/paper-card';
import { blur, components, dilate, greyOf, inkMask, localMeans, scaledPixels, type Component, type Grey } from './card-image';

const MAX_SIDE = 1400;
const RULING_DARKNESS = 0.06;
const WINDOW_SHARE = 1 / 25;
const SEARCH_MARGIN_SHARE = 0.25;
const MIN_GRID_WIDTH_SHARE = 0.3;
const MIN_GRID_HEIGHT_SHARE = 0.08;
/** Ruling covers a small share of its bounding box; shadows and backgrounds fill it. */
const MAX_GRID_DENSITY = 0.35;
/** A frame drawn around the grid is skipped when a shape almost as wide sits inside it. */
const INNER_GRID_WIDTH_SHARE = 0.8;

/** Sampling of the rough outline while looking for the ruling, in pixels per cell. */
const PROFILE_CELL = 40;
/** How far past the rough outline the ruling may lie, as a share of its size. */
const PROFILE_MARGIN_SHARE = 0.15;
const MIN_SPAN_SHARE = 0.55;
/** Share of a line's length that must be ink for the ruling to count as found. */
const MIN_RULING_STRENGTH = 0.03;
/** Relative darkness at which a pixel counts as fully inked when measuring lines. */
const FULL_DARKNESS = 0.25;
const RIDGE_REACH = 6;
const WEAKEST_WEIGHT = 0.3;
/** Keeps the fit near the rough outline, so a neighbouring card's frame cannot pull it a cell away. */
const DRIFT_PENALTY = 0.5;

/**
 * Finds a rough outline (the biggest connected set of lines, or the framing guide) and then fits
 * the card's ruling inside it: evenly spaced lines, four across and ten down.
 */
export class GridLocator implements CardLocator {
  locate(picture: ImageBitmap, around: Quad | null): Quad | null {
    const scaled = scaledPixels(picture, MAX_SIDE);
    const whole = blur(blur(greyOf(scaled)));
    const near = around === null ? null : (around.map((corner) => scale(corner, scaled.scale)) as unknown as Quad);
    const roughs = [...outlines(whole, near), ...(near === null ? [] : [near])];
    const fits = roughs.flatMap((rough) => fitRuling(whole, rough) ?? []);
    const best = fits.reduce<Fit | null>((winner, fit) => (winner === null || fit.score > winner.score ? fit : winner), null);
    const found = best?.corners ?? roughs[0];
    return found === undefined ? null : (found.map((corner) => scale(corner, 1 / scaled.scale)) as unknown as Quad);
  }
}

interface Fit {
  readonly corners: Quad;
  readonly score: number;
}

/** The biggest set of lines, outlined both by its extreme points and by its bounding box. */
function outlines(whole: Grey, near: Quad | null): Quad[] {
  const area = searchArea(whole, near);
  const region = cropGrey(whole, area);
  const mask = dilate(inkMask(region, Math.max(region.width, region.height) * WINDOW_SHARE, RULING_DARKNESS));
  const grid = biggestGrid(components(mask), region);
  if (grid === null) {
    return [];
  }
  const shift = (corners: readonly Point[]) => corners.map((corner) => ({ x: corner.x + area.left, y: corner.y + area.top })) as unknown as Quad;
  const box = [
    { x: grid.left, y: grid.top },
    { x: grid.right + 1, y: grid.top },
    { x: grid.right + 1, y: grid.bottom + 1 },
    { x: grid.left, y: grid.bottom + 1 },
  ];
  return [shift(extremeCorners(grid, region.width)), shift(box)];
}

function fitRuling(whole: Grey, rough: Quad): Fit | null {
  const width = Math.round(COLUMNS * PROFILE_CELL * (1 + 2 * PROFILE_MARGIN_SHARE));
  const height = Math.round(ROWS * PROFILE_CELL * (1 + 2 * PROFILE_MARGIN_SHARE));
  const marginX = COLUMNS * PROFILE_CELL * PROFILE_MARGIN_SHARE;
  const marginY = ROWS * PROFILE_CELL * PROFILE_MARGIN_SHARE;
  const inner = rectQuad(COLUMNS * PROFILE_CELL, ROWS * PROFILE_CELL).map((corner) => ({ x: corner.x + marginX, y: corner.y + marginY })) as unknown as Quad;
  const toPicture = homography(inner, rough);
  const pixels = new Uint8ClampedArray(width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const point = project(toPicture, { x: x + 0.5, y: y + 0.5 });
      const column = Math.min(whole.width - 1, Math.max(0, Math.round(point.x)));
      const row = Math.min(whole.height - 1, Math.max(0, Math.round(point.y)));
      pixels[y * width + x] = whole.pixels[row * whole.width + column]!;
    }
  }
  const means = localMeans({ width, height, pixels }, PROFILE_CELL);
  const across = new Float64Array(height);
  const down = new Float64Array(width);
  pixels.forEach((value, index) => {
    const darkness = Math.min(1, Math.max(0, (means[index]! - value) / means[index]! / FULL_DARKNESS));
    across[Math.floor(index / width)]! += darkness / width;
    down[index % width]! += darkness / height;
  });
  const rows = evenLines(ridges(across), ROWS, marginY);
  const columns = evenLines(ridges(down), COLUMNS, marginX);
  if (rows === null || columns === null) {
    return null;
  }
  const fitted = [
    { x: columns.first, y: rows.first },
    { x: columns.last, y: rows.first },
    { x: columns.last, y: rows.last },
    { x: columns.first, y: rows.last },
  ];
  return { corners: fitted.map((corner) => project(toPicture, corner)) as unknown as Quad, score: rows.score + columns.score };
}

/** Keeps narrow peaks only: ruling is thin, while a row of digits darkens a broad band. */
function ridges(profile: Float64Array): Float64Array {
  return profile.map((value, index) => {
    const before = profile[index - RIDGE_REACH] ?? value;
    const after = profile[index + RIDGE_REACH] ?? value;
    return Math.max(0, value - (before + after) / 2);
  });
}

/** The first and last of `cells + 1` evenly spaced lines, every one of them dark: a shifted fit always misses one. */
function evenLines(profile: Float64Array, cells: number, margin: number): { first: number; last: number; score: number } | null {
  const strength = (position: number) => {
    const at = Math.round(position);
    return Math.max(profile[at - 1] ?? 0, profile[at] ?? 0, profile[at + 1] ?? 0);
  };
  let best = { first: 0, last: 0, score: 0 };
  const minimumSpan = profile.length * MIN_SPAN_SHARE;
  for (let first = 0; first < profile.length; first += 1) {
    for (let last = first + minimumSpan; last < profile.length; last += 1) {
      let total = 0;
      let weakest = Infinity;
      for (let line = 0; line <= cells; line += 1) {
        const value = strength(first + ((last - first) * line) / cells);
        total += value;
        weakest = Math.min(weakest, value);
      }
      const drift = (Math.abs(first - margin) + Math.abs(profile.length - margin - last)) / profile.length;
      const score = weakest + WEAKEST_WEIGHT * (total / (cells + 1)) - DRIFT_PENALTY * drift;
      if (score > best.score) {
        best = { first: first + 0.5, last: last + 0.5, score };
      }
    }
  }
  return best.score >= MIN_RULING_STRENGTH * (1 + WEAKEST_WEIGHT) ? best : null;
}

interface Area {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

function scale(point: Point, factor: number): Point {
  return { x: point.x * factor, y: point.y * factor };
}

function searchArea(grey: Grey, around: Quad | null): Area {
  if (around === null) {
    return { left: 0, top: 0, width: grey.width, height: grey.height };
  }
  const xs = around.map((corner) => corner.x);
  const ys = around.map((corner) => corner.y);
  const marginX = (Math.max(...xs) - Math.min(...xs)) * SEARCH_MARGIN_SHARE;
  const marginY = (Math.max(...ys) - Math.min(...ys)) * SEARCH_MARGIN_SHARE;
  const left = Math.max(0, Math.floor(Math.min(...xs) - marginX));
  const top = Math.max(0, Math.floor(Math.min(...ys) - marginY));
  const right = Math.min(grey.width, Math.ceil(Math.max(...xs) + marginX));
  const bottom = Math.min(grey.height, Math.ceil(Math.max(...ys) + marginY));
  return { left, top, width: right - left, height: bottom - top };
}

function cropGrey(grey: Grey, area: Area): Grey {
  const pixels = new Uint8ClampedArray(area.width * area.height);
  for (let y = 0; y < area.height; y += 1) {
    const from = (area.top + y) * grey.width + area.left;
    pixels.set(grey.pixels.subarray(from, from + area.width), y * area.width);
  }
  return { width: area.width, height: area.height, pixels };
}

function biggestGrid(found: readonly Component[], region: Grey): Component | null {
  const wide = found.filter((component) => {
    const width = component.right - component.left + 1;
    const height = component.bottom - component.top + 1;
    return (
      width >= region.width * MIN_GRID_WIDTH_SHARE &&
      height >= region.height * MIN_GRID_HEIGHT_SHARE &&
      component.pixels.length <= width * height * MAX_GRID_DENSITY &&
      component.left > 0 &&
      component.top > 0 &&
      component.right < region.width - 1 &&
      component.bottom < region.height - 1
    );
  });
  let grid = wide.reduce<Component | null>((best, component) => (best === null || component.pixels.length > best.pixels.length ? component : best), null);
  while (grid !== null) {
    const outer = grid;
    const inner = wide
      .filter((component) => inside(component, outer) && component.right - component.left >= (outer.right - outer.left) * INNER_GRID_WIDTH_SHARE)
      .reduce<Component | null>((best, component) => (best === null || component.pixels.length > best.pixels.length ? component : best), null);
    if (inner === null) {
      return outer;
    }
    grid = inner;
  }
  return null;
}

function inside(component: Component, outer: Component): boolean {
  return component !== outer && component.left > outer.left && component.right < outer.right && component.top > outer.top && component.bottom < outer.bottom;
}

function extremeCorners(grid: Component, width: number): Point[] {
  let topLeft = { x: 0, y: 0, score: Infinity };
  let topRight = { x: 0, y: 0, score: -Infinity };
  let bottomRight = { x: 0, y: 0, score: -Infinity };
  let bottomLeft = { x: 0, y: 0, score: Infinity };
  for (const index of grid.pixels) {
    const x = index % width;
    const y = (index - x) / width;
    if (x + y < topLeft.score) topLeft = { x, y, score: x + y };
    if (x + y > bottomRight.score) bottomRight = { x, y, score: x + y };
    if (x - y > topRight.score) topRight = { x, y, score: x - y };
    if (x - y < bottomLeft.score) bottomLeft = { x, y, score: x - y };
  }
  return [topLeft, topRight, bottomRight, bottomLeft].map(({ x, y }) => ({ x: x + 0.5, y: y + 0.5 }));
}

