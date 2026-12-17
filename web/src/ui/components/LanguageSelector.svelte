<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { locale, type Locale } from '../i18n/locale.svelte';

  const names: Record<Locale, () => string> = {
    es: () => m.language_es(),
    en: () => m.language_en(),
  };
  const id = $props.id();
</script>

<div class="language">
  <label for={id} class="visually-hidden">{m.language_label()}</label>
  <select
    {id}
    value={locale.current}
    onchange={(event) => locale.change(event.currentTarget.value as Locale)}
  >
    {#each locale.all as option (option)}
      <option value={option} lang={option}>{names[option]()}</option>
    {/each}
  </select>
</div>

<style>
  select {
    min-height: var(--touch-target);
    padding: var(--space-1) var(--space-3);
    border: var(--border-width) solid var(--border-strong);
    border-radius: var(--radius-s);
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
  }
</style>
