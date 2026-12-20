<script lang="ts">
  import type { SessionConnection } from '../application/session-connection';
  import type { ViewRole } from '../lib/protocol/ViewRole';
  import { locale } from '../ui/i18n/locale.svelte';
  import RoleScreen from '../ui/screens/role/RoleScreen.svelte';
  import ScenarioPicker, { type ScenarioGroup } from './ScenarioPicker.svelte';

  interface Props {
    connection: SessionConnection;
    picker: { groups: readonly ScenarioGroup[]; scenario: string; roles: readonly ViewRole[]; role: ViewRole } | null;
  }

  let { connection, picker }: Props = $props();

  function replay(event: KeyboardEvent) {
    if (event.key === 'r' && !event.ctrlKey && !event.metaKey && !(event.target instanceof HTMLInputElement) && !(event.target instanceof HTMLSelectElement)) {
      window.location.reload();
    }
  }
</script>

<svelte:window onkeydown={replay} />

{#key locale.current}
  <RoleScreen {connection} />
{/key}

{#if picker}
  <ScenarioPicker {...picker} />
{/if}
