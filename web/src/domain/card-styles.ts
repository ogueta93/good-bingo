import type { CardStyle } from '../lib/protocol/CardStyle';
import type { SessionView } from '../lib/protocol/SessionView';

export const DEFAULT_CARD_STYLE: CardStyle = 'neonSign';

export const CARD_STYLES: readonly CardStyle[] = [
  'neonSign',
  'marquee',
  'slotMachine',
  'arcade',
  'deckOfCards',
  'vipTicket',
  'synthwave',
  'luckyTable',
  'vipJewel',
  'roulette',
  'jukebox',
  'cabaret',
];

export function cardStyleOf(view: SessionView, player: number | null | undefined): CardStyle {
  return view.public.players.find((known) => known.id === player)?.cardStyle ?? DEFAULT_CARD_STYLE;
}
