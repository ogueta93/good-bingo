<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import type { Role, StoredAccess } from '../../../domain/access';
  import Button from '../../components/Button.svelte';
  import Panel from '../../components/Panel.svelte';
  import { router } from '../../router/router.svelte';

  interface Props {
    accesses: StoredAccess[];
  }

  let { accesses }: Props = $props();

  const roleNames: Record<Role, () => string> = {
    display: () => m.role_display(),
    host: () => m.role_host(),
    player: () => m.role_player(),
  };
</script>

{#if accesses.length > 0}
  <Panel title={m.entry_continue_title()}>
    <p class="hint">{m.entry_continue_hint()}</p>
    <ul>
      {#each accesses as access (`${access.gameCode}/${access.role}`)}
        <li>
          <Button
            variant="secondary"
            onclick={() => router.go({ name: 'role', role: access.role, gameCode: access.gameCode })}
          >
            {m.entry_continue_item({ role: roleNames[access.role](), code: access.gameCode })}
          </Button>
        </li>
      {/each}
    </ul>
  </Panel>
{/if}

<style>
  ul {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li :global(.button) {
    width: 100%;
  }

  .hint {
    color: var(--text-muted);
  }
</style>
