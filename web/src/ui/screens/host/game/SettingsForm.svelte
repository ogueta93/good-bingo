<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import { bingoPercentageOf, CARDS_PER_SERIES, isValidSeriesCount, splitExceedsPool, splitOf } from '../../../../domain/host-inputs';
  import Button from '../../../components/Button.svelte';
  import CheckField from '../../../components/CheckField.svelte';
  import CurrencyField from '../../../components/CurrencyField.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import ExtraPotForm from './ExtraPotForm.svelte';
  import MoneyField from '../../../components/MoneyField.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import Dialog from '../../../components/Dialog.svelte';
  import PrizeSplitFields from '../../../components/PrizeSplitFields.svelte';
  import Toast from '../../../components/Toast.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  interface Props {
    open: boolean;
  }

  let { open = $bindable() }: Props = $props();

  const context = host();
  const id = $props.id();
  const saved = untrack(() => context.view.public.config);

  let priceCents = $state<number | null>(saved.priceCents);
  let currency = $state(saved.currency);
  let rounding = $state(saved.rounding);
  let linePercentage = $state(splitOf(saved).linePercentage);
  let hostPercentage = $state(splitOf(saved).hostPercentage);
  let series = $state(1);
  let notice = $state<string | null>(null);
  let seriesNotice = $state<string | null>(null);
  let openings = $state(0);

  const settings = new Submission();
  const adding = new Submission();

  $effect(() => {
    if (open) untrack(showSavedValues);
  });

  function showSavedValues() {
    const config = context.view.public.config;
    priceCents = config.priceCents;
    currency = config.currency;
    rounding = config.rounding;
    ({ linePercentage, hostPercentage } = splitOf(config));
    series = 1;
    seriesNotice = null;
    openings += 1;
  }

  const tooHigh = $derived(splitExceedsPool({ linePercentage, hostPercentage }));
  const invalidPrice = $derived(priceCents === null || priceCents <= 0);

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (invalidPrice || tooHigh || priceCents === null) {
      return;
    }
    const price = priceCents;
    settings.run(async () => {
      await context.commands.changeSettings({
        priceCents: price,
        linePercentage,
        bingoPercentage: bingoPercentageOf({ linePercentage, hostPercentage }),
        currency,
        rounding,
      });
      notice = m.settings_saved();
      open = false;
    });
  }

  function addSeries(event: SubmitEvent) {
    event.preventDefault();
    if (isValidSeriesCount(series)) {
      const count = series;
      adding.run(async () => {
        await context.commands.addSeries(count);
        seriesNotice = m.series_added({ cards: count * CARDS_PER_SERIES });
      });
    }
  }
</script>

<Dialog bind:open title={m.settings_title()} sheet wide>
  {#key openings}
    <form id="{id}-settings" class="form" onsubmit={save} novalidate>
      <CurrencyField bind:value={currency} />
      <MoneyField
        id="{id}-price"
        label={m.field_price()}
        bind:cents={priceCents}
        {currency}
        required
        error={invalidPrice ? m.invalid_amount() : undefined}
      />
      <div class="pair">
        <PrizeSplitFields {id} bind:linePercentage bind:hostPercentage />
      </div>
      <CheckField id="{id}-rounding" label={m.field_rounding()} hint={m.rounding_hint()} bind:checked={rounding} />
    </form>

    {#if context.can('setExtraPot')}
      <ExtraPotForm {currency} />
    {/if}

    <form class="form series section" onsubmit={addSeries} novalidate>
      <NumberField
        id="{id}-series"
        label={m.field_add_series()}
        bind:value={series}
        min={1}
        max={100}
        hint={m.add_series_hint({ cards: (isValidSeriesCount(series) ? series : 0) * CARDS_PER_SERIES })}
        error={isValidSeriesCount(series) ? undefined : m.invalid_series_count()}
      />
      <ErrorMessage failure={adding.failure} />
      {#if seriesNotice}<p class="added" role="status">{seriesNotice}</p>{/if}
      <Button type="submit" variant="secondary" icon="plus" busy={adding.busy} onclick={() => (seriesNotice = null)}>{m.add_series_button()}</Button>
    </form>
  {/key}

  {#snippet actions()}
    <ErrorMessage failure={settings.failure} />
    <div class="buttons">
      <Button variant="secondary" onclick={() => (open = false)}>{m.close_button()}</Button>
      <Button type="submit" form="{id}-settings" icon="check" busy={settings.busy}>{m.save_settings_button()}</Button>
    </div>
  {/snippet}
</Dialog>

<Toast bind:message={notice} />

<style>
  .form {
    display: grid;
    gap: var(--space-4);
  }

  .section {
    padding-top: var(--space-4);
    border-top: var(--px) solid var(--neon-violet-deep);
  }

  .added {
    color: var(--success);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--space-2);
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .form:not(.series) {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
      gap: var(--space-3) var(--space-4);
    }

    .form:not(.series) > .pair {
      grid-column: 2;
      grid-row: 1 / span 2;
      grid-template-columns: minmax(0, 1fr);
      gap: var(--space-3);
    }

    .form:not(.series) > :global(:last-child) {
      grid-column: 1 / -1;
    }

    .section {
      padding-top: var(--space-3);
    }
  }

  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    align-items: start;
    gap: var(--space-4);
  }
</style>
