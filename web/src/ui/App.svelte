<script lang="ts">
  import { untrack } from 'svelte';
  import { findAccess } from '../domain/access';
  import type { SessionConnection } from '../application/session-connection';
  import { locale } from './i18n/locale.svelte';
  import { router } from './router/router.svelte';
  import { services } from './services';
  import EntryScreen from './screens/entry/EntryScreen.svelte';
  import RoleScreen from './screens/role/RoleScreen.svelte';

  const app = services();
  let connection = $state.raw<SessionConnection | null>(null);

  const roleRoute = $derived(router.current.name === 'role' ? router.current : null);
  const roleKey = $derived(roleRoute ? `${roleRoute.role}/${roleRoute.gameCode}` : null);

  $effect(() => {
    if (roleKey === null) {
      return;
    }
    const route = untrack(() => roleRoute);
    if (route === null) {
      return;
    }
    const access = findAccess(app.entry.stored(), route.gameCode, route.role);
    if (access === undefined) {
      router.replace({ name: 'join', gameCode: route.gameCode, role: route.role, linkCode: null });
      return;
    }
    const opened = app.connect(access);
    opened.start();
    connection = opened;
    return () => {
      opened.dispose();
      connection = null;
    };
  });
</script>

{#key locale.current}
  {#if router.current.name === 'role'}
    {#if connection}
      <RoleScreen {connection} />
    {/if}
  {:else}
    {#key router.current}
      <EntryScreen route={router.current} />
    {/key}
  {/if}
{/key}
