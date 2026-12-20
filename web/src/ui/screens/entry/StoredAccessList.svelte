<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Role, StoredAccess } from '../../../domain/access';
  import Button from '../../components/Button.svelte';
  import { router } from '../../router/router.svelte';

  interface Props {
    accesses: StoredAccess[];
  }

  let { accesses }: Props = $props();

  const id = $props.id();
  const roleNames: Record<Role, () => string> = {
    display: () => m.role_display(),
    host: () => m.role_host(),
    player: () => m.role_player(),
  };

  const keyOf = (access: StoredAccess) => `${access.gameCode}/${access.role}`;
  const itemName = (access: StoredAccess) =>
    m.entry_continue_item({ role: roleNames[access.role](), code: access.gameCode });

  let selected = $state('');
  const chosen = $derived(accesses.find((access) => keyOf(access) === selected) ?? accesses[0]);

  function resume(access: StoredAccess | undefined) {
    if (access) router.go({ name: 'role', role: access.role, gameCode: access.gameCode });
  }
</script>

{#if accesses.length === 1}
  <div class="continue">
    <Button variant="secondary" onclick={() => resume(accesses[0])}>
      {m.entry_continue_one({ item: itemName(accesses[0]!) })}
    </Button>
  </div>
{:else if accesses.length > 1}
  <div class="continue many">
    <label for={id} class="visually-hidden">{m.entry_continue_title()}</label>
    <select {id} value={chosen ? keyOf(chosen) : ''} onchange={(event) => (selected = event.currentTarget.value)}>
      {#each accesses as access (keyOf(access))}
        <option value={keyOf(access)}>{itemName(access)}</option>
      {/each}
    </select>
    <Button variant="secondary" onclick={() => resume(chosen)}>{m.entry_continue_title()}</Button>
  </div>
{/if}

<style>
  .continue {
    display: grid;
  }

  .continue.many {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: var(--space-2);
  }

  .continue :global(.button) {
    width: 100%;
    padding-block: var(--space-1);
    font-size: var(--text-s);
  }

  select {
    min-width: 0;
    min-height: var(--touch-target);
    padding: var(--space-1) var(--space-2);
    border: var(--px) solid var(--neon-violet-deep);
    border-radius: 0;
    background: var(--surface-field);
    color: var(--text-strong);
    font: inherit;
  }
</style>
