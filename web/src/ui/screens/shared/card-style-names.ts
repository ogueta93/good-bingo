import { m } from '../../../paraglide/messages';
import type { CardStyle } from '../../../lib/protocol/CardStyle';

const NAMES: Record<CardStyle, () => string> = {
  neonSign: () => m.card_style_neonSign(),
  marquee: () => m.card_style_marquee(),
  slotMachine: () => m.card_style_slotMachine(),
  arcade: () => m.card_style_arcade(),
  deckOfCards: () => m.card_style_deckOfCards(),
  vipTicket: () => m.card_style_vipTicket(),
  synthwave: () => m.card_style_synthwave(),
  luckyTable: () => m.card_style_luckyTable(),
  vipJewel: () => m.card_style_vipJewel(),
  roulette: () => m.card_style_roulette(),
  jukebox: () => m.card_style_jukebox(),
  cabaret: () => m.card_style_cabaret(),
};

export function cardStyleName(style: CardStyle): string {
  return NAMES[style]();
}
