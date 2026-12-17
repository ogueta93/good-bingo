<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { SettlementView } from '../../../lib/protocol/SettlementView';
  import PayoutPanel from '../../components/PayoutPanel.svelte';
  import { formatMoney } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import { figureName } from './figure-names';

  interface Props {
    settlement: SettlementView;
    gameNumber: number;
    nicknameOf: (player: number) => string;
    highlightPlayer?: number;
  }

  let { settlement, gameNumber, nicknameOf, highlightPlayer }: Props = $props();

  const money = (cents: number) => formatMoney(cents, locale.current);

  function payoutLabel(payout: SettlementView['payouts'][number]): string {
    const label = m.payout_label({
      figure: figureName(payout.figure),
      nickname: nicknameOf(payout.player),
      card: payout.card,
    });
    return payout.player === highlightPlayer ? m.your_prize({ label }) : label;
  }
</script>

<PayoutPanel
  title={m.settlement_title({ number: gameNumber })}
  sign={m.payout_sign()}
  rows={[
    { label: m.settlement_pool(), amount: money(settlement.poolCents), highlight: highlightPlayer === undefined },
    ...settlement.payouts.map((payout) => ({
      label: payoutLabel(payout),
      amount: money(payout.amountCents),
      icon: 'sym_ticket_winner' as const,
      highlight: payout.player === highlightPlayer,
    })),
    { label: m.settlement_host_share(), amount: money(settlement.hostShareCents) },
  ]}
/>
