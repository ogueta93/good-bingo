import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { AwardView } from '../../src/lib/protocol/AwardView';
import { awardFigure, awardText, awardTitle } from '../../src/ui/screens/display/gala/award-texts';
import { formatMoney } from '../../src/ui/i18n/format';
import { locale } from '../../src/ui/i18n/locale.svelte';
import { CARD_A_ROWS, freeCard } from '../support/player-view';

const award = (kind: AwardView['kind'], figure: AwardView['figure'], card: AwardView['card'] = null): AwardView => ({
  kind,
  winners: [1],
  figure,
  card,
});

describe('award texts', () => {
  beforeEach(() => locale.change('en'));
  afterEach(() => locale.change('es'));

  it('titles and explains each award in the display language', () => {
    const sharpener = award('pencilSharpener', { type: 'count', count: 3 });
    expect(awardTitle(sharpener)).toBe('The Pencil Sharpener');
    expect(awardText(sharpener)).not.toBe('');
    locale.change('es');
    expect(awardTitle(sharpener)).toBe('El Afilalápices');
  });

  it('counts with the right plural', () => {
    expect(awardFigure(award('pencilSharpener', { type: 'count', count: 3 }), 'en')).toBe('3 lines');
    expect(awardFigure(award('pencilSharpener', { type: 'count', count: 1 }), 'en')).toBe('1 line');
  });

  it('formats money in the display locale', () => {
    expect(awardFigure(award('patron', { type: 'amount', cents: 1250 }), 'en')).toBe(`${formatMoney(1250, 'en')} invested`);
  });

  it('counts the balls of a bingo', () => {
    expect(awardFigure(award('speedy', { type: 'balls', balls: 31 }), 'en')).toBe('Bingo in 31 balls');
  });

  it('shows a multiplier with one decimal', () => {
    expect(awardFigure(award('sniper', { type: 'times', tenths: 35 }), 'en')).toBe('×3.5 what they spent');
    expect(awardFigure(award('sniper', { type: 'times', tenths: 40 }), 'en')).toBe('×4 what they spent');
    locale.change('es');
    expect(awardFigure(award('sniper', { type: 'times', tenths: 35 }), 'es')).toBe('×3,5 lo invertido');
  });

  it('names the card of the cursed card', () => {
    const cursed = award('cursedCard', { type: 'count', count: 5 }, freeCard(42, CARD_A_ROWS));
    expect(awardFigure(cursed, 'en')).toBe('Card 42: 5 games without a prize');
  });
});
