<script lang="ts">
  import { m } from '../../paraglide/messages';
  import type { Currency } from '../../lib/protocol/Currency';
  import { CURRENCIES, CURRENCY_SYMBOLS } from '../i18n/currency.svelte';
  import SegmentedControl from './SegmentedControl.svelte';

  interface Props {
    value: Currency;
  }

  let { value = $bindable() }: Props = $props();

  const NAMES: Record<Currency, () => string> = {
    eur: m.currency_eur,
    usd: m.currency_usd,
    gbp: m.currency_gbp,
  };
</script>

<div class="currency">
  <span class="label" aria-hidden="true">{m.field_currency()}</span>
  <SegmentedControl
    label={m.field_currency()}
    bind:value
    options={CURRENCIES.map((currency) => ({ value: currency, label: CURRENCY_SYMBOLS[currency], title: NAMES[currency]() }))}
  />
</div>

<style>
  .currency {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2) var(--space-3);
  }

  .label {
    font-weight: 600;
  }

  .currency :global(.segmented) {
    flex: 0 0 auto;
    flex-wrap: nowrap;
  }

  .currency :global(.option) {
    flex: 0 0 auto;
    min-width: 3rem;
    font-family: var(--font-digits);
    font-size: var(--text-xl);
    font-weight: 400;
  }
</style>
