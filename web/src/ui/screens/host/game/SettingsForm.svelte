<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import { exceedsPool, hostSharePercentage, isValidSeriesCount } from '../../../../domain/host-inputs';
  import Button from '../../../components/Button.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import MoneyField from '../../../components/MoneyField.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import Panel from '../../../components/Panel.svelte';
  import Toast from '../../../components/Toast.svelte';
  import { formatPercent } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  const context = host();
  const id = $props.id();
  const config = untrack(() => context.view.public.config);

  let priceCents = $state<number | null>(config.priceCents);
  let linePercentage = $state(config.linePercentage);
  let bingoPercentage = $state(config.bingoPercentage);
  let series = $state(1);
  let notice = $state<string | null>(null);

  const settings = new Submission();
  const adding = new Submission();
  const tooHigh = $derived(exceedsPool({ linePercentage, bingoPercentage }));
  const invalidPrice = $derived(priceCents === null || priceCents <= 0);

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (invalidPrice || tooHigh || priceCents === null) {
      return;
    }
    const price = priceCents;
    settings.run(async () => {
      await context.commands.changeSettings({ priceCents: price, linePercentage, bingoPercentage });
      notice = m.settings_saved();
    });
  }

  function addSeries(event: SubmitEvent) {
    event.preventDefault();
    if (isValidSeriesCount(series)) {
      const count = series;
      adding.run(async () => {
        await context.commands.addSeries(count);
        notice = m.series_added({ cards: count * 6 });
      });
    }
  }
</script>

<Panel title={m.settings_title()}>
  <form class="form" onsubmit={save} novalidate>
    <MoneyField
      id="{id}-price"
      label={m.field_price()}
      bind:cents={priceCents}
      required
      error={invalidPrice ? m.invalid_amount() : undefined}
    />
    <div class="pair">
      <NumberField id="{id}-line" label={m.field_line_percentage()} bind:value={linePercentage} min={0} max={100} required />
      <NumberField
        id="{id}-bingo"
        label={m.field_bingo_percentage()}
        bind:value={bingoPercentage}
        min={0}
        max={100}
        required
        error={tooHigh ? m.distribution_too_high() : undefined}
        hint={tooHigh
          ? undefined
          : m.host_share_hint({ percent: formatPercent(hostSharePercentage({ linePercentage, bingoPercentage }), locale.current) })}
      />
    </div>
    <ErrorMessage failure={settings.failure} />
    <Button type="submit" busy={settings.busy}>{m.save_settings_button()}</Button>
  </form>

  <form class="form" onsubmit={addSeries} novalidate>
    <NumberField
      id="{id}-series"
      label={m.field_add_series()}
      bind:value={series}
      min={1}
      max={100}
      hint={m.add_series_hint({ cards: (isValidSeriesCount(series) ? series : 0) * 6 })}
      error={isValidSeriesCount(series) ? undefined : m.invalid_series_count()}
    />
    <ErrorMessage failure={adding.failure} />
    <Button type="submit" variant="secondary" busy={adding.busy}>{m.add_series_button()}</Button>
  </form>
</Panel>

<Toast bind:message={notice} />

<style>
  .form {
    display: grid;
    gap: var(--space-4);
  }

  .pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    align-items: start;
    gap: var(--space-4);
  }
</style>
