const GLYPHS: Record<string, readonly string[]> = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '%': ['##..#', '##..#', '...#.', '..#..', '.#...', '#..##', '#..##'],
  '€': ['..###', '.#...', '####.', '.#...', '####.', '.#...', '..###'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '-': ['...', '...', '...', '###', '...', '...', '...'],
  ',': ['..', '..', '..', '..', '.#', '.#', '#.'],
  '.': ['.', '.', '.', '.', '.', '.', '#'],
  ':': ['.', '.', '#', '.', '.', '#', '.'],
  ' ': ['..', '..', '..', '..', '..', '..', '..'],
};

const SPACES = /[\u00a0\u202f]/g;

function glyphsOf(text: string): (readonly string[])[] {
  return [...text.replace(SPACES, ' ')].map((character) => GLYPHS[character] ?? []);
}

export function hasGlyphs(text: string): boolean {
  return [...text.replace(SPACES, ' ')].every((character) => character in GLYPHS);
}

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;

export function digitRuns(text: string, gap = 1): { x: number; y: number; width: number }[] {
  const runs: { x: number; y: number; width: number }[] = [];
  let offset = 0;
  for (const glyph of glyphsOf(text)) {
    glyph.forEach((row, y) => {
      for (const match of row.matchAll(/#+/g)) {
        runs.push({ x: offset + match.index, y, width: match[0].length });
      }
    });
    offset += (glyph[0]?.length ?? 0) + gap;
  }
  return runs;
}

export function digitsWidth(text: string, gap = 1): number {
  const glyphs = glyphsOf(text);
  return glyphs.reduce((width, glyph) => width + (glyph[0]?.length ?? 0) + gap, 0) - (glyphs.length > 0 ? gap : 0);
}
