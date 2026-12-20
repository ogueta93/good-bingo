<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import Field from './Field.svelte';

  interface Props extends Omit<HTMLInputAttributes, 'value'> {
    id: string;
    label: string;
    value: string;
    hint?: string | undefined;
    error?: string | undefined;
    code?: boolean;
  }

  let { id, label, value = $bindable(), hint, error, type = 'text', code = false, ...rest }: Props = $props();
</script>

<Field {id} {label} {hint} {error}>
  {#snippet control({ describedBy, invalid })}
    <input {...rest} class={{ code }} {id} {type} bind:value aria-describedby={describedBy} aria-invalid={invalid} />
  {/snippet}
</Field>

<style>
  :global(.field) input.code {
    font-family: var(--font-code);
    font-size: 1.5em;
    line-height: 1;
    letter-spacing: 0.08em;
  }
</style>
