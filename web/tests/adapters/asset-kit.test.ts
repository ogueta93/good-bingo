import { describe, expect, it } from 'vitest';
import { createAssetKit, kitFrame, kitPiece } from '../../src/adapters/asset-kit';

const ORIGINALS = {
  '/kit/Sprites/sym_ticket.png': '/assets/sym_ticket.png',
  '/kit/Sprites/cur_coin.png': '/assets/cur_coin.png',
  '/kit/Sprites/btn_draw.png': '/assets/original-btn_draw.png',
  '/kit/Sprites/main_lottery_drum.png': '/assets/original-drum.png',
};

const DERIVED = {
  '/web/.kit-pieces/btn_draw.png': '/assets/btn_draw.png',
  '/web/.kit-pieces/btn_draw_pressed.png': '/assets/btn_draw_pressed.png',
  '/web/.kit-pieces/main_payout_panel.png': '/assets/main_payout_panel.png',
};

describe('createAssetKit', () => {
  it('finds text-free pieces by name', () => {
    const kit = createAssetKit(ORIGINALS, DERIVED, true);

    expect(kit.kitPiece('sym_ticket')).toBe('/assets/sym_ticket.png');
    expect(kit.kitPiece('cur_coin')).toBe('/assets/cur_coin.png');
    expect(kit.kitPiece('sym_money_bag')).toBeUndefined();
  });

  it('uses the derived piece instead of an original with text', () => {
    const kit = createAssetKit(ORIGINALS, DERIVED, true);

    expect(kit.kitPiece('btn_draw')).toBe('/assets/btn_draw.png');
  });

  it('never returns an original with text, even without a derived piece', () => {
    const kit = createAssetKit(ORIGINALS, {}, true);

    expect(kit.kitPiece('btn_draw')).toBeUndefined();
    expect(kit.kitPiece('main_lottery_drum')).toBeUndefined();
    expect(kit.kitFrame('btn_draw')).toBeUndefined();
  });

  it('returns each frame with its slices', () => {
    const kit = createAssetKit(ORIGINALS, DERIVED, true);

    expect(kit.kitFrame('btn_draw')).toEqual({
      url: '/assets/btn_draw.png',
      slice: { top: 6, right: 4, bottom: 12, left: 13 },
      inset: { top: 3, right: 4, bottom: 7, left: 13 },
      fill: true,
      repeat: 'stretch',
    });
    expect(kit.kitFrame('btn_draw_pressed')?.slice).toEqual({ top: 8, right: 4, bottom: 10, left: 13 });
    expect(kit.kitFrame('main_payout_panel')).toMatchObject({ fill: false, slice: { top: 19, bottom: 8 } });
  });

  it('finds nothing when the kit is turned off', () => {
    const kit = createAssetKit(ORIGINALS, DERIVED, false);

    expect(kit.kitPiece('sym_ticket')).toBeUndefined();
    expect(kit.kitFrame('btn_draw')).toBeUndefined();
  });
});

describe('asset kit in tests and builds without the kit', () => {
  it('finds no piece', () => {
    expect(kitPiece('sym_ticket')).toBeUndefined();
    expect(kitFrame('btn_draw')).toBeUndefined();
  });
});
