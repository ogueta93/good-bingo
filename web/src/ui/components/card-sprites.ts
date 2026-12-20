import type { CardStyle } from '../../lib/protocol/CardStyle';

export const SPRITE_SIZE = 10;

export type SpriteName =
  | 'cherry'
  | 'seven'
  | 'bell'
  | 'gem'
  | 'heart'
  | 'crown'
  | 'bolt'
  | 'sparkle'
  | 'joystick'
  | 'spade'
  | 'club'
  | 'diamond'
  | 'star'
  | 'moon'
  | 'coin'
  | 'chip'
  | 'dice'
  | 'clover'
  | 'horseshoe'
  | 'sun'
  | 'wheel'
  | 'note'
  | 'record'
  | 'tophat';

type Grid = readonly string[];
type Mask = (x: number, y: number) => boolean;

const MIDDLE = (SPRITE_SIZE - 1) / 2;

const disc =
  (cx: number, cy: number, radius: number): Mask =>
  (x, y) =>
    Math.hypot(x - cx, y - cy) <= radius;

const box =
  (x0: number, y0: number, x1: number, y1: number): Mask =>
  (x, y) =>
    x >= x0 && x <= x1 && y >= y0 && y <= y1;

const anyOf =
  (...masks: Mask[]): Mask =>
  (x, y) =>
    masks.some((mask) => mask(x, y));

const lit =
  (base: string, dark: string) =>
  (x: number, y: number): string =>
    x + y < 6 ? 'w' : x + y > 11 ? dark : base;

function outside(mask: Mask, x: number, y: number): boolean {
  return x < 0 || y < 0 || x >= SPRITE_SIZE || y >= SPRITE_SIZE || !mask(x, y);
}

function outlined(mask: Mask, paint: (x: number, y: number) => string): Grid {
  return Array.from({ length: SPRITE_SIZE }, (_, y) =>
    Array.from({ length: SPRITE_SIZE }, (_, x) => {
      if (!mask(x, y)) return '.';
      const edge = [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ].some(([nx, ny]) => outside(mask, nx!, ny!));
      return edge ? 'o' : paint(x, y);
    }).join(''),
  );
}

function starMask(points: number, outer: number, inner: number): Mask {
  const corners = Array.from({ length: points * 2 }, (_, index) => {
    const angle = -Math.PI / 2 + (index * Math.PI) / points;
    const radius = index % 2 === 0 ? outer : inner;
    return [MIDDLE + radius * Math.cos(angle), 5.2 + radius * Math.sin(angle)] as const;
  });
  return (x, y) => {
    let inside = false;
    for (let i = 0, j = corners.length - 1; i < corners.length; j = i, i += 1) {
      const [xi, yi] = corners[i]!;
      const [xj, yj] = corners[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
}

function chipPaint(x: number, y: number): string {
  const distance = Math.hypot(x - MIDDLE, y - MIDDLE);
  if (distance > 3.2) return Math.round((Math.atan2(y - MIDDLE, x - MIDDLE) / Math.PI) * 4) % 2 === 0 ? 'w' : 'r';
  return distance > 2.2 ? 'R' : 'r';
}

function wheelPaint(x: number, y: number): string {
  const distance = Math.hypot(x - MIDDLE, y - MIDDLE);
  if (distance > 2.6) return Math.round((Math.atan2(y - MIDDLE, x - MIDDLE) / Math.PI) * 6 + 12) % 2 === 0 ? 'r' : 'k';
  if (distance > 1.4) return 'N';
  return 'g';
}

function recordPaint(x: number, y: number): string {
  const distance = Math.hypot(x - MIDDLE, y - MIDDLE);
  if (distance < 0.8) return 'k';
  if (distance < 2) return 'r';
  if (x + y < 5) return 's';
  return Math.floor(distance * 1.5) % 2 === 0 ? 'k' : 'o';
}

function dicePaint(x: number, y: number): string {
  const corner = [2, 7].includes(x) && [2, 7].includes(y);
  const centre = [4, 5].includes(x) && [4, 5].includes(y);
  if (corner || centre) return 'k';
  return x === 8 || y === 8 ? 's' : 'w';
}

const SPRITES: Record<SpriteName, Grid> = {
  cherry: ['......NN..', '.....N.N..', '....N...N.', '...N....N.', '..N.....N.', '.ooo...ooo', 'orwro.orwr', 'orrro.orrr', 'orrRo.orrR', '.ooo...ooo'],
  seven: ['oooooooooo', 'orrrrrrrro', 'orwwwwwrro', 'oooooorrro', '.....orrro', '....orrro.', '...orrro..', '...orrro..', '..orrro...', '..ooooo...'],
  bell: ['....oo....', '...oggo...', '..oggggo..', '..owgggo..', '..owgggo..', '.oggggggo.', '.oggggggo.', 'oGGGGGGGGo', 'oooooooooo', '....oo....'],
  gem: ['..........', '..oooooo..', '.owwcccco.', 'owcccccCco', 'oooooooooo', '.occcccCo.', '..occcCo..', '...occo...', '....oo....', '..........'],
  heart: ['..........', '.oo....oo.', 'oppo..oppo', 'opwpooppPo', 'oppppppPPo', '.oppppPPo.', '..oppPPo..', '...oPPo...', '....oo....', '..........'],
  crown: ['..........', 'o...oo...o', 'oo.oggo.oo', 'ogooggoogo', 'oggggggggo', 'ogrggcgggo', 'oggggggggo', 'oGGGGGGGGo', 'oooooooooo', '..........'],
  bolt: ['....ooooo.', '...occco..', '..occco...', '.occcoooo.', 'occcccccco', 'oooocccco.', '...occco..', '..occo....', '.occo.....', '.oo.......'],
  sparkle: ['....o.....', '...ogo....', '...ogo....', '.oogwgoo..', 'ogwwwwwgo.', '.oogwgoo..', '...ogo....', '...ogo....', '....o.....', '..........'],
  joystick: ['...ooo....', '..orrro...', '..orwro...', '..orrro...', '...oko....', '...oko....', '.oooooooo.', 'occcccccco', 'oCCCCCCCCo', 'oooooooooo'],
  spade: ['....oo....', '...okko...', '..okkkko..', '.okkkkkko.', 'okwkkkkkko', 'okkkkkkkko', '.ookkkkoo.', '...okko...', '..okkkko..', '..oooooo..'],
  club: outlined(anyOf(disc(4.5, 2.4, 2.4), disc(2.2, 5.2, 2.4), disc(6.8, 5.2, 2.4), box(4, 4, 5, 8), box(3, 8, 6, 9)), (x, y) =>
    x + y < 5 ? 'w' : 'k',
  ),
  diamond: outlined((x, y) => Math.abs(x - MIDDLE) / 4.6 + Math.abs(y - MIDDLE) / 5 <= 1, lit('r', 'R')),
  star: outlined(starMask(5, 5.6, 2.6), lit('g', 'G')),
  moon: outlined((x, y) => disc(MIDDLE, MIDDLE, 4.6)(x, y) && !disc(6.6, 3.2, 3.5)(x, y), lit('g', 'G')),
  coin: outlined(disc(MIDDLE, MIDDLE, 4.8), (x, y) => {
    const distance = Math.hypot(x - MIDDLE, y - MIDDLE);
    if (distance > 2.6 && distance < 3.5) return 'G';
    return x + y < 6 ? 'w' : 'g';
  }),
  chip: outlined(disc(MIDDLE, MIDDLE, 4.8), chipPaint),
  dice: outlined(box(0, 0, 9, 9), dicePaint),
  clover: outlined(anyOf(disc(3, 2.6, 2.2), disc(6, 2.6, 2.2), disc(3, 5.6, 2.2), disc(6, 5.6, 2.2)), (x, y) =>
    x + y < 5 ? 'w' : x + y > 10 ? 'N' : 'n',
  ),
  horseshoe: outlined(
    (x, y) => {
      const distance = Math.hypot(x - MIDDLE, y - 5);
      return distance <= 4.8 && distance >= 2.4 && !(y < 4 && Math.abs(x - MIDDLE) < 1.6);
    },
    (x, y) => (y === 7 && (x === 1 || x === 8) ? 'k' : x + y < 6 ? 'w' : 's'),
  ),
  sun: outlined(
    (x, y) => disc(MIDDLE, 5, 4.6)(x, y) && !(y >= 6 && y % 2 === 1),
    (_, y) => (y < 3 ? 'g' : y < 5 ? 'G' : y < 7 ? 'p' : 'P'),
  ),
  wheel: outlined(disc(MIDDLE, MIDDLE, 4.8), wheelPaint),
  note: [
    '....ooo...',
    '....ocooo.',
    '....occcco',
    '....ocooco',
    '....oco.oo',
    '....oco...',
    '.ooooco...',
    'occccco...',
    'owcccCo...',
    '.ooooo....',
  ],
  record: outlined(disc(MIDDLE, MIDDLE, 4.8), recordPaint),
  tophat: [
    '..........',
    '..oooooo..',
    '..oskkko..',
    '..oskkko..',
    '..oskkko..',
    '..orrrro..',
    '..oskkko..',
    'oooooooooo',
    'osskkkkkko',
    'oooooooooo',
  ],
};

export interface SpriteLayer {
  readonly key: string;
  readonly path: string;
}

export function spriteLayers(name: SpriteName): SpriteLayer[] {
  const paths = new Map<string, string>();
  SPRITES[name].forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      const key = row[x]!;
      if (key === '.') continue;
      let end = x;
      while (row[end + 1] === key) end += 1;
      const width = end - x + 1;
      paths.set(key, `${paths.get(key) ?? ''}M${x} ${y}h${width}v1h-${width}z`);
      x = end;
    }
  });
  return [...paths].map(([key, path]) => ({ key, path }));
}

export const CARD_FILLERS: Record<CardStyle, readonly SpriteName[]> = {
  neonSign: ['star', 'heart', 'moon', 'bolt', 'sparkle'],
  marquee: ['star', 'sparkle', 'coin'],
  slotMachine: ['cherry', 'seven', 'bell', 'gem'],
  arcade: ['joystick', 'coin', 'heart', 'bolt'],
  deckOfCards: ['spade', 'heart', 'club', 'diamond'],
  vipTicket: ['chip', 'coin', 'chip', 'star'],
  synthwave: ['sun', 'bolt', 'sparkle', 'moon'],
  luckyTable: ['clover', 'horseshoe', 'dice', 'chip'],
  vipJewel: ['gem', 'crown', 'diamond', 'sparkle'],
  roulette: ['wheel', 'chip', 'coin', 'diamond'],
  jukebox: ['note', 'record', 'star', 'heart'],
  cabaret: ['tophat', 'star', 'sparkle', 'heart'],
};

export const OUTLINED_FILLERS: Partial<Record<CardStyle, readonly string[]>> = {
  neonSign: ['var(--neon-pink)', 'var(--neon-cyan)', 'var(--gold-300)'],
};

export function fillerFor(style: CardStyle, emptyIndex: number, seed: number): SpriteName {
  const fillers = CARD_FILLERS[style];
  return fillers[(emptyIndex + seed) % fillers.length]!;
}
