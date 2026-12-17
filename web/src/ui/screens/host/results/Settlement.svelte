<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { SettlementView } from '../../../../lib/protocol/SettlementView';
  import Panel from '../../../components/Panel.svelte';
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

<Panel title={m.settlement_title({ number: gameNumber })}>
  <dl class="lines">
    <dt>{m.settlement_pool()}</dt>
    <dd>{money(settlement.poolCents)}</dd>
    {#each settlement.payouts as payout (`${payout.figure}-${payout.card}`)}
      <dt>
        {m.payout_label({
          figure: figureName(payout.figure),
          nickname: nicknameOf(context.view, payout.player),
          card: payout.card,
        })}
      </dt>
      <dd>{money(payout.amountCents)}</dd>
    {/each}
    <dt>{m.settlement_host_share()}</dt>
    <dd>{money(settlement.hostShareCents)}</dd>
  </dl>
</Panel>

<style>
  .lines {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-2) var(--space-3);
    margin: 0;
  }

  dt {
    color: var(--text-normal);
  }

  dd {
    margin: 0;
    color: var(--text-strong);
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
</style>
