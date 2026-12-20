<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { bingoPercentageOf, splitExceedsPool } from '../../domain/host-inputs';
  import { formatPercent } from '../i18n/format';
  import { locale } from '../i18n/locale.svelte';
  import NumberField from './NumberField.svelte';

  interface Props {
    id: string;
    linePercentage: number;
    hostPercentage: number;
  }

  let { id, linePercentage = $bindable(), hostPercentage = $bindable() }: Props = $props();

  const tooHigh = $derived(splitExceedsPool({ linePercentage, hostPercentage }));
  const bingo = $derived(bingoPercentageOf({ linePercentage, hostPercentage }));
</script>

<NumberField id="{id}-line" label={m.field_line_percentage()} bind:value={linePercentage} min={0} max={100} required />
<NumberField
  id="{id}-host"
  label={m.field_host_percentage()}
  bind:value={hostPercentage}
  min={0}
  max={100}
  required
  error={tooHigh ? m.split_too_high() : undefined}
  hint={tooHigh ? undefined : m.bingo_share_hint({ percent: formatPercent(bingo, locale.current) })}
/>
