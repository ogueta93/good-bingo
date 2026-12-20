<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { Currency } from '../../../../lib/protocol/Currency';
  import Button from '../../../components/Button.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import MoneyField from '../../../components/MoneyField.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  interface Props {
    currency: Currency;
  }

  let { currency }: Props = $props();

  const context = host();
  const id = $props.id();
  let amountCents = $state<number | null>(untrack(() => context.view.public.game.extraPotCents));
  let saved = $state<string | null>(null);
  const saving = new Submission();
  const invalid = $derived(amountCents === null || amountCents < 0);

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (amountCents === null || invalid) return;
    const amount = amountCents;
    saving.run(async () => {
      await context.commands.setExtraPot(amount);
      saved = m.extra_pot_saved();
    });
  }
</script>

<form class="extra-pot" onsubmit={save} novalidate>
  <MoneyField
    id="{id}-extra-pot"
    label={m.field_extra_pot()}
    bind:cents={amountCents}
    {currency}
    hint={m.extra_pot_hint()}
    error={invalid ? m.invalid_amount() : undefined}
  />
  <ErrorMessage failure={saving.failure} />
  {#if saved}<p class="saved" role="status">{saved}</p>{/if}
  <Button type="submit" variant="secondary" icon="bag" busy={saving.busy} onclick={() => (saved = null)}>{m.save_extra_pot_button()}</Button>
</form>

<style>
  .extra-pot {
    display: grid;
    gap: var(--space-4);
    padding-top: var(--space-4);
    border-top: var(--px) solid var(--neon-violet-deep);
  }

  .saved {
    color: var(--success);
  }
</style>
