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
};

export const GLYPH_WIDTH = 5;
export const GLYPH_HEIGHT = 7;

export function digitRuns(text: string, gap = 1): { x: number; y: number; width: number }[] {
  const runs: { x: number; y: number; width: number }[] = [];
  [...text].forEach((character, index) => {
    const offset = index * (GLYPH_WIDTH + gap);
    GLYPHS[character]?.forEach((row, y) => {
      for (const match of row.matchAll(/#+/g)) {
        runs.push({ x: offset + match.index, y, width: match[0].length });
      }
    });
  });
  return runs;
}

export function digitsWidth(text: string, gap = 1): number {
  return text.length * (GLYPH_WIDTH + gap) - gap;
}
