<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import CurrencyField from '../../components/CurrencyField.svelte';
  import CheckField from '../../components/CheckField.svelte';
  import MoneyField from '../../components/MoneyField.svelte';
  import type { Currency } from '../../../lib/protocol/Currency';
  import NumberField from '../../components/NumberField.svelte';
  import PrizeSplitFields from '../../components/PrizeSplitFields.svelte';
  import {
    bingoPercentageOf,
    CARDS_PER_SERIES,
    DEFAULT_HOST_PERCENTAGE,
    DEFAULT_LINE_PERCENTAGE,
    DEFAULT_SERIES,
    isValidSeriesCount,
    MAX_SERIES_PER_REQUEST,
    splitExceedsPool,
  } from '../../../domain/host-inputs';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import { Submission } from '../../submission.svelte';

  const app = services();
  const submission = new Submission();
  const id = $props.id();

  let priceCents = $state<number | null>(100);
  let currency = $state<Currency>('eur');
  let linePercentage = $state(DEFAULT_LINE_PERCENTAGE);
  let hostPercentage = $state(DEFAULT_HOST_PERCENTAGE);
  let series = $state(DEFAULT_SERIES);
  let rounding = $state(true);
  let attempted = $state(false);

  const priceError = $derived(attempted && (priceCents === null || priceCents <= 0));
  const distributionError = $derived(splitExceedsPool({ linePercentage, hostPercentage }));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    attempted = true;
    if (priceCents === null || priceCents <= 0 || distributionError) {
      return;
    }
    const price = priceCents;
    submission.run(async () => {
      const access = await app.entry.create({
        priceCents: price,
        linePercentage,
        bingoPercentage: bingoPercentageOf({ linePercentage, hostPercentage }),
        series,
        currency,
        rounding,
      });
      router.go({ name: 'role', role: access.role, gameCode: access.gameCode });
    });
  }
</script>

<form class="form" onsubmit={submit} novalidate>
  <div class="fields">
    <MoneyField
      id="{id}-price"
      label={m.field_price()}
      bind:cents={priceCents}
      {currency}
      required
      error={priceError ? m.invalid_amount() : undefined}
    />
    <NumberField
      id="{id}-series"
      label={m.field_series()}
      bind:value={series}
      min={1}
      max={MAX_SERIES_PER_REQUEST}
      required
      hint={m.series_hint({ perSeries: CARDS_PER_SERIES, cards: (isValidSeriesCount(series) ? series : 0) * CARDS_PER_SERIES })}
    />
    <PrizeSplitFields {id} bind:linePercentage bind:hostPercentage />
    <CurrencyField bind:value={currency} />
    <CheckField id="{id}-rounding" label={m.field_rounding()} hint={m.rounding_hint()} bind:checked={rounding} />
  </div>
  <ErrorMessage failure={submission.failure} />
  <Button type="submit" icon="ticket" busy={submission.busy}>{m.create_button()}</Button>
</form>

<style>
  .form {
    display: grid;
    gap: var(--space-4);
  }

  .fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
    gap: var(--space-3);
  }

  .fields :global(.check-field) {
    display: contents;
  }

  .fields :global(.choice) {
    align-self: end;
  }

  .fields :global(.check-field > .hint) {
    grid-column: 1 / -1;
  }
</style>
