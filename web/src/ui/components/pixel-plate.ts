export interface PlateColors {
  readonly outline: string;
  readonly light: string;
  readonly body: string;
  readonly shade: string;
}

export const PLATE_SLICE = 3;

const PATTERN = [' OOOOO ', 'OLLLLLO', 'OLBBBSO', 'OLBBBSO', 'OLBBBSO', 'OSSSSSO', ' OOOOO '];

function svg(colors: PlateColors): string {
  const fills: Record<string, string> = { O: colors.outline, L: colors.light, B: colors.body, S: colors.shade };
  const rects = PATTERN.flatMap((row, y) =>
    [...row].flatMap((cell, x) => (fills[cell] ? [`<rect x="${x}" y="${y}" width="1" height="1" fill="${fills[cell]}"/>`] : [])),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="7" height="7" viewBox="0 0 7 7" shape-rendering="crispEdges">${rects.join('')}</svg>`;
}

export function plateImage(colors: PlateColors): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg(colors))}")`;
}
