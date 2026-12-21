<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Figure } from '../../../lib/protocol/Figure';
  import type { SettlementView } from '../../../lib/protocol/SettlementView';
  import PayoutPanel from '../../components/PayoutPanel.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import { figureName } from './figure-names';
  import { prizesByPlayer, type PlayerPrize } from '../../../domain/payouts';

  interface Props {
    settlement: SettlementView;
    gameNumber: number;
    nicknameOf: (player: number) => string;
    highlightPlayer?: number;
    summarized?: readonly Figure[];
    spread?: boolean;
  }

  let { settlement, gameNumber, nicknameOf, highlightPlayer, summarized = [], spread = false }: Props = $props();

  const FIGURES: readonly Figure[] = ['line', 'bingo'];

  const money = (cents: number) => formatMoney(cents, locale.current);

  function prizeLabel(prize: PlayerPrize): string {
    const nickname = nicknameOf(prize.player);
    const label =
      prize.cards.length > 1
        ? m.payout_label_cards({
            nickname,
            cards: new Intl.ListFormat(locale.current, { type: 'conjunction' }).format(prize.cards.map(String)),
          })
        : m.payout_label({ nickname, card: prize.cards[0]! });
    return prize.player === highlightPlayer ? m.your_prize({ label }) : label;
  }

  const figureIcon = (figure: Figure) => (figure === 'line' ? ('line' as const) : ('winner' as const));

  function summary(figure: Figure, prizes: readonly PlayerPrize[]) {
    const cards = prizes.reduce((total, prize) => total + prize.cards.length, 0);
    return {
      label:
        cards > prizes.length
          ? m.payout_group_label_cards({ count: prizes.length, cards })
          : m.payout_group_label({ count: prizes.length }),
      amount: money(prizes.reduce((total, prize) => total + prize.amountCents, 0)),
      icon: figureIcon(figure),
      highlight: prizes.some((prize) => prize.player === highlightPlayer),
    };
  }

  function figureSection(figure: Figure, prizes: readonly PlayerPrize[]) {
    return {
      title: figureName(figure),
      rows: summarized.includes(figure)
        ? [summary(figure, prizes)]
        : prizes.map((prize) => ({
            label: prizeLabel(prize),
            amount: money(prize.amountCents),
            icon: figureIcon(figure),
            highlight: prize.player === highlightPlayer,
          })),
    };
  }

  const sections = $derived.by(() => {
    const prizes = prizesByPlayer(settlement.payouts);
    const figures = FIGURES.flatMap((figure) => {
      const won = prizes.filter((prize) => prize.figure === figure);
      return won.length > 0 ? [figureSection(figure, won)] : [];
    });
    return [
      { rows: [{ label: m.settlement_pool(), amount: money(settlement.poolCents), highlight: highlightPlayer === undefined }] },
      ...figures,
      ...(settlement.hostShareCents > 0
        ? [{ rows: [{ label: m.settlement_host_share(), amount: money(settlement.hostShareCents) }] }]
        : []),
      ...(settlement.carryOverCents > 0
        ? [{ rows: [{ label: m.settlement_carry_over(), amount: money(settlement.carryOverCents), icon: 'bag' as const }] }]
        : []),
    ];
  });
</script>

<PayoutPanel title={m.settlement_title({ number: gameNumber })} sign={m.payout_sign()} {sections} {spread} />
