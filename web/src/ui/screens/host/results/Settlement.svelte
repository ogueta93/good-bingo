<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { SettlementView } from '../../../../lib/protocol/SettlementView';
  import PayoutPanel from '../../../components/PayoutPanel.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { figureName } from '../figure-names';
  import { host, nicknameOf } from '../host-context';

  interface Props {
    settlement: SettlementView;
    gameNumber: number;
  }

  let { settlement, gameNumber }: Props = $props();

  const context = host();
  const money = (cents: number) => formatMoney(cents, locale.current);
</script>

<PayoutPanel
  title={m.settlement_title({ number: gameNumber })}
  sign={m.payout_sign()}
  rows={[
    { label: m.settlement_pool(), amount: money(settlement.poolCents), highlight: true },
    ...settlement.payouts.map((payout) => ({
      label: m.payout_label({
        figure: figureName(payout.figure),
        nickname: nicknameOf(context.view, payout.player),
        card: payout.card,
      }),
      amount: money(payout.amountCents),
      icon: 'sym_ticket_winner' as const,
    })),
    { label: m.settlement_host_share(), amount: money(settlement.hostShareCents) },
  ]}
/>
