import type { AwardKind } from '../../../../lib/protocol/AwardKind';
import type { AwardView } from '../../../../lib/protocol/AwardView';
import { formatTenths } from '../../../../domain/session-stats';
import { m } from '../../../../paraglide/messages';
import { formatMoney } from '../../../i18n/format';

interface FigureValues {
  readonly count: number;
  readonly amount: string;
  readonly balls: number;
  readonly times: string;
  readonly card: number;
}

interface AwardTexts {
  readonly title: () => string;
  readonly text: () => string;
  readonly figure: (values: FigureValues) => string;
}

const TEXTS: Record<AwardKind, AwardTexts> = {
  pencilSharpener: { title: m.award_pencil_sharpener_title, text: m.award_pencil_sharpener_text, figure: m.award_pencil_sharpener_figure },
  cardRoyalty: { title: m.award_card_royalty_title, text: m.award_card_royalty_text, figure: m.award_card_royalty_figure },
  patron: { title: m.award_patron_title, text: m.award_patron_text, figure: m.award_patron_figure },
  charity: { title: m.award_charity_title, text: m.award_charity_text, figure: m.award_charity_figure },
  octopus: { title: m.award_octopus_title, text: m.award_octopus_text, figure: m.award_octopus_figure },
  sniper: { title: m.award_sniper_title, text: m.award_sniper_text, figure: m.award_sniper_figure },
  loyalJinx: { title: m.award_loyal_jinx_title, text: m.award_loyal_jinx_text, figure: m.award_loyal_jinx_figure },
  speedy: { title: m.award_speedy_title, text: m.award_speedy_text, figure: m.award_speedy_figure },
  patience: { title: m.award_patience_title, text: m.award_patience_text, figure: m.award_patience_figure },
  officialJinx: { title: m.award_official_jinx_title, text: m.award_official_jinx_text, figure: m.award_official_jinx_figure },
  hotStreak: { title: m.award_hot_streak_title, text: m.award_hot_streak_text, figure: m.award_hot_streak_figure },
  sharingIsCaring: { title: m.award_sharing_is_caring_title, text: m.award_sharing_is_caring_text, figure: m.award_sharing_is_caring_figure },
  gambler: { title: m.award_gambler_title, text: m.award_gambler_text, figure: m.award_gambler_figure },
  scrooge: { title: m.award_scrooge_title, text: m.award_scrooge_text, figure: m.award_scrooge_figure },
  potHunter: { title: m.award_pot_hunter_title, text: m.award_pot_hunter_text, figure: m.award_pot_hunter_figure },
  cursedCard: { title: m.award_cursed_card_title, text: m.award_cursed_card_text, figure: m.award_cursed_card_figure },
  pinocchio: { title: m.award_pinocchio_title, text: m.award_pinocchio_text, figure: m.award_pinocchio_figure },
  myopic: { title: m.award_myopic_title, text: m.award_myopic_text, figure: m.award_myopic_figure },
  siesta: { title: m.award_siesta_title, text: m.award_siesta_text, figure: m.award_siesta_figure },
  indecisive: { title: m.award_indecisive_title, text: m.award_indecisive_text, figure: m.award_indecisive_figure },
  coffeeBreak: { title: m.award_coffee_break_title, text: m.award_coffee_break_text, figure: m.award_coffee_break_figure },
  nervousFinger: { title: m.award_nervous_finger_title, text: m.award_nervous_finger_text, figure: m.award_nervous_finger_figure },
};

export function awardTitle(award: AwardView): string {
  return TEXTS[award.kind].title();
}

export function awardText(award: AwardView): string {
  return TEXTS[award.kind].text();
}

export function awardFigure(award: AwardView, locale: string): string {
  const figure = award.figure;
  return TEXTS[award.kind].figure({
    count: figure.type === 'count' ? figure.count : 0,
    amount: figure.type === 'amount' ? formatMoney(figure.cents, locale) : '',
    balls: figure.type === 'balls' ? figure.balls : 0,
    times: figure.type === 'times' ? formatTenths(figure.tenths, locale) : '',
    card: award.card?.id ?? 0,
  });
}
