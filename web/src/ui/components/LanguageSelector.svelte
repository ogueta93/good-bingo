<script lang="ts">
  import { m } from '../../paraglide/messages';
  import { locale, type Locale, type LocaleChoice } from '../i18n/locale.svelte';

  interface Props {
    compact?: boolean;
  }

  let { compact = false }: Props = $props();

  const names: Record<Locale, () => string> = {
    es: () => m.language_es(),
    en: () => m.language_en(),
  };
  const id = $props.id();

  const autoName = $derived(m.language_auto({ language: names[locale.current]() }));
</script>

<div class="language">
  <label for={id} class="visually-hidden">{m.language_label()}</label>
  <select {id} value={locale.choice} onchange={(event) => locale.change(event.currentTarget.value as LocaleChoice)}>
    <option value="auto" aria-label={autoName}>{compact ? m.language_auto_short() : autoName}</option>
    {#each locale.all as option (option)}
      <option value={option} lang={option} aria-label={names[option]()}
        >{compact ? option.toUpperCase() : names[option]()}</option
      >
    {/each}
  </select>
</div>

<style>
  select {
    min-height: var(--touch-target);
    padding: var(--space-1) var(--space-3);
    border: var(--px) solid var(--neon-violet-deep);
    border-radius: 0;
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
  }
</style>
