<script lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  import Field from './Field.svelte';

  interface Props extends Omit<HTMLInputAttributes, 'value'> {
    id: string;
    label: string;
    value: string;
    hint?: string | undefined;
    error?: string | undefined;
  }

  let { id, label, value = $bindable(), hint, error, type = 'text', ...rest }: Props = $props();
</script>

<Field {id} {label} {hint} {error}>
  {#snippet control({ describedBy, invalid })}
    <input {...rest} {id} {type} bind:value aria-describedby={describedBy} aria-invalid={invalid} />
  {/snippet}
</Field>
