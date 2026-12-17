<script lang="ts">
  import Field from './Field.svelte';
  import { locale } from '../i18n/locale.svelte';
  import { formatAmount, parseAmount } from '../i18n/format';

  interface Props {
    id: string;
    label: string;
    cents: number | null;
    hint?: string | undefined;
    error?: string | undefined;
    required?: boolean;
  }

  let { id, label, cents = $bindable(), hint, error, required = false }: Props = $props();

  let text = $state(cents === null ? '' : formatAmount(cents, locale.current));

  function update(event: Event & { currentTarget: HTMLInputElement }) {
    text = event.currentTarget.value;
    cents = parseAmount(text);
  }
</script>

<Field {id} {label} {hint} {error}>
  {#snippet control({ describedBy, invalid })}
    <div class="money">
      <input
        {id}
        type="text"
        inputmode="decimal"
        autocomplete="off"
        {required}
        value={text}
        oninput={update}
        aria-describedby={describedBy}
        aria-invalid={invalid}
      />
      <span aria-hidden="true">€</span>
    </div>
  {/snippet}
</Field>

<style>
  .money {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  span {
    color: var(--text-strong);
    font-weight: 700;
  }
</style>
