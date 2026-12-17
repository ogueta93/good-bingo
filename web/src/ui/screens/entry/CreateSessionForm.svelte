<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import MoneyField from '../../components/MoneyField.svelte';
  import NumberField from '../../components/NumberField.svelte';
  import { formatPercent } from '../../i18n/format';
  import { locale } from '../../i18n/locale.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import { Submission } from '../../submission.svelte';

  const app = services();
  const submission = new Submission();
  const id = $props.id();

  let priceCents = $state<number | null>(100);
  let linePercentage = $state(20);
  let bingoPercentage = $state(70);
  let series = $state(10);
  let attempted = $state(false);

  const priceError = $derived(attempted && (priceCents === null || priceCents <= 0));
  const distributionError = $derived(linePercentage + bingoPercentage > 100);
  const hostShare = $derived(Math.max(0, 100 - linePercentage - bingoPercentage));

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
        bingoPercentage,
        series,
      });
      router.go({ name: 'role', role: access.role, gameCode: access.gameCode });
    });
  }
</script>

<form class="form" onsubmit={submit} novalidate>
  <MoneyField
    id="{id}-price"
    label={m.field_price()}
    bind:cents={priceCents}
    required
    error={priceError ? m.invalid_amount() : undefined}
  />
  <div class="pair">
    <NumberField
      id="{id}-line"
      label={m.field_line_percentage()}
      bind:value={linePercentage}
      min={0}
      max={100}
      required
    />
    <NumberField
      id="{id}-bingo"
      label={m.field_bingo_percentage()}
      bind:value={bingoPercentage}
      min={0}
      max={100}
      required
      error={distributionError ? m.distribution_too_high() : undefined}
      hint={distributionError ? undefined : m.host_share_hint({ percent: formatPercent(hostShare, locale.current) })}
    />
  </div>
  <NumberField
    id="{id}-series"
    label={m.field_series()}
    bind:value={series}
    min={1}
    max={100}
    required
    hint={m.series_hint()}
  />
  <ErrorMessage failure={submission.failure} />
  <Button type="submit" icon="sym_ticket" busy={submission.busy}>{m.create_button()}</Button>
</form>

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
