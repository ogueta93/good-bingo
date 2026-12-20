<script lang="ts">
  import Field from './Field.svelte';

  interface Props {
    id: string;
    label: string;
    value: number;
    min?: number;
    max?: number;
    step?: number;
    hint?: string | undefined;
    error?: string | undefined;
    required?: boolean;
    inline?: boolean;
  }

  let {
    id,
    label,
    value = $bindable(),
    min,
    max,
    step = 1,
    hint,
    error,
    required = false,
    inline = false,
  }: Props = $props();
</script>

<Field {id} {label} {hint} {error} {inline}>
  {#snippet control({ describedBy, invalid })}
    <input
      {id}
      type="number"
      inputmode="numeric"
      {min}
      {max}
      {step}
      {required}
      bind:value
      aria-describedby={describedBy}
      aria-invalid={invalid}
    />
  {/snippet}
</Field>
