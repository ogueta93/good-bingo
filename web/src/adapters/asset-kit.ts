const textFreePieces = import.meta.glob<string>(
  [
    '$kit/Sprites/sym_{ball_blank,ball_blank_yellow,ball_blank_blue,ball_blank_green,ball_blank_purple}.png',
    '$kit/Sprites/sym_{money_bag,ticket,ticket_winner,pick_marker,scratch_card,keno_board}.png',
    '$kit/Sprites/cur_coin.png',
    '$kit/Sprites/anim_{ball_roll,drum_spin}.png',
  ],
  { eager: true, query: '?url', import: 'default' },
);

const derivedPieces = import.meta.glob<string>('$kitPieces/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export type ButtonPiece = 'btn_draw' | 'btn_claim' | 'btn_buy' | 'btn_play' | 'btn_quick';
export type ButtonState = 'normal' | 'hover' | 'pressed' | 'disabled';
export type HudPiece = 'hud_match' | 'hud_picks' | 'hud_prize';
export type FramePiece =
  | ButtonPiece
  | `${ButtonPiece}_${Exclude<ButtonState, 'normal'>}`
  | `${HudPiece}_band`
  | `${HudPiece}_body`
  | 'main_payout_panel'
  | 'main_keno_table';

export type KitPiece =
  | FramePiece
  | HudPiece
  | 'main_lottery_drum'
  | 'main_lottery_drum_lights'
  | 'anim_ball_roll'
  | 'anim_drum_spin'
  | IconPiece
  | `sym_ball_${'blank_yellow' | 'blank_blue' | 'blank_green' | 'blank_purple'}`;

export type IconPiece =
  | 'cur_coin'
  | 'sym_money_bag'
  | 'sym_ticket'
  | 'sym_ticket_winner'
  | 'sym_pick_marker'
  | 'sym_scratch_card'
  | 'sym_keno_board'
  | 'sym_ball_blank';

export interface Edges {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface FrameSlices {
  readonly slice: Edges;
  readonly inset: Edges;
  readonly fill: boolean;
  readonly repeat: 'stretch' | 'round';
}

export interface KitFrameImage extends FrameSlices {
  readonly url: string;
}

const BUTTON: FrameSlices = {
  slice: { top: 6, right: 4, bottom: 12, left: 13 },
  inset: { top: 3, right: 4, bottom: 7, left: 13 },
  fill: true,
  repeat: 'stretch',
};
const BUTTON_PRESSED: FrameSlices = {
  ...BUTTON,
  slice: { top: 8, right: 4, bottom: 10, left: 13 },
  inset: { top: 5, right: 4, bottom: 5, left: 13 },
};
const HUD_BAND: FrameSlices = {
  slice: { top: 2, right: 12, bottom: 1, left: 12 },
  inset: { top: 1, right: 12, bottom: 1, left: 12 },
  fill: true,
  repeat: 'stretch',
};
const HUD_BODY: FrameSlices = {
  slice: { top: 1, right: 5, bottom: 6, left: 5 },
  inset: { top: 1, right: 5, bottom: 4, left: 5 },
  fill: true,
  repeat: 'stretch',
};

const SLICES: Record<FramePiece, FrameSlices> = {
  ...buttonSlices('btn_draw'),
  ...buttonSlices('btn_claim'),
  ...buttonSlices('btn_buy'),
  ...buttonSlices('btn_play'),
  ...buttonSlices('btn_quick'),
  hud_match_band: HUD_BAND,
  hud_picks_band: HUD_BAND,
  hud_prize_band: HUD_BAND,
  hud_match_body: HUD_BODY,
  hud_picks_body: HUD_BODY,
  hud_prize_body: HUD_BODY,
  main_payout_panel: {
    slice: { top: 19, right: 5, bottom: 8, left: 5 },
    inset: { top: 3, right: 5, bottom: 8, left: 5 },
    fill: false,
    repeat: 'stretch',
  },
  main_keno_table: {
    slice: { top: 8, right: 9, bottom: 19, left: 9 },
    inset: { top: 8, right: 9, bottom: 19, left: 9 },
    fill: false,
    repeat: 'stretch',
  },
};

function buttonSlices<P extends ButtonPiece>(piece: P): Record<P | `${P}_${'hover' | 'pressed' | 'disabled'}`, FrameSlices> {
  return {
    [piece]: BUTTON,
    [`${piece}_hover`]: BUTTON,
    [`${piece}_pressed`]: BUTTON_PRESSED,
    [`${piece}_disabled`]: BUTTON,
  } as Record<P | `${P}_${'hover' | 'pressed' | 'disabled'}`, FrameSlices>;
}

const PIECES_WITH_TEXT: ReadonlySet<string> = new Set([
  ...Object.keys(SLICES),
  'hud_match',
  'hud_picks',
  'hud_prize',
  'main_lottery_drum',
  'main_lottery_drum_lights',
]);

export interface AssetKit {
  kitPiece(name: KitPiece): string | undefined;
  kitFrame(name: FramePiece): KitFrameImage | undefined;
}

export function createAssetKit(
  originals: Record<string, string>,
  derived: Record<string, string>,
  enabled: boolean,
): AssetKit {
  const textFree = [...byFileName(originals)].filter(([name]) => !PIECES_WITH_TEXT.has(name));
  const pieces = enabled ? new Map([...textFree, ...byFileName(derived)]) : new Map<string, string>();
  const kitPiece = (name: KitPiece) => pieces.get(name);
  return {
    kitPiece,
    kitFrame(name) {
      const url = kitPiece(name);
      return url ? { url, ...SLICES[name] } : undefined;
    },
  };
}

function byFileName(urls: Record<string, string>): Map<string, string> {
  return new Map(Object.entries(urls).map(([path, url]) => [path.slice(path.lastIndexOf('/') + 1, -4), url]));
}

export const { kitPiece, kitFrame } = createAssetKit(
  textFreePieces,
  derivedPieces,
  import.meta.env.VITE_ASSET_KIT !== 'off',
);
