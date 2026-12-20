<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { m } from '../../../paraglide/messages';
  import { MAX_NICKNAME_LENGTH } from '../../../domain/nickname';
  import type { Role } from '../../../domain/access';
  import type { JoinDetails } from '../../../application/session-entry';
  import Button from '../../components/Button.svelte';
  import ErrorMessage from '../../components/ErrorMessage.svelte';
  import SegmentedControl from '../../components/SegmentedControl.svelte';
  import TextField from '../../components/TextField.svelte';
  import { router } from '../../router/router.svelte';
  import { services } from '../../services';
  import { Submission } from '../../submission.svelte';

  type PlayerMethod = 'nickname' | 'link';

  interface Props {
    role: Role;
    gameCode?: string;
    linkCode?: string | null;
    hostCode?: string | null;
  }

  let { role, gameCode = '', linkCode = null, hostCode = null }: Props = $props();

  const app = services();
  const submission = new Submission();
  const id = $props.id();

  const initial = untrack(() => ({ role, gameCode, linkCode, hostCode }));
  const secretInLink = Boolean(
    initial.gameCode &&
      ((initial.role === 'player' && initial.linkCode) || (initial.role === 'host' && initial.hostCode)),
  );

  let code = $state(initial.gameCode);
  let nickname = $state('');
  let secret = $state((initial.role === 'host' ? initial.hostCode : initial.linkCode) ?? '');
  let method = $state<PlayerMethod>(initial.linkCode ? 'link' : 'nickname');
  let attempted = $state(false);

  const missing = (value: string) => attempted && value.trim().length === 0;
  const codeMissing = $derived(missing(code));
  const nicknameMissing = $derived(missing(nickname));
  const secretMissing = $derived(missing(secret));

  function details(): JoinDetails | null {
    const fields = [code, ...(role === 'display' ? [] : [role === 'player' && method === 'nickname' ? nickname : secret])];
    if (fields.some((value) => value.trim().length === 0)) {
      return null;
    }
    switch (role) {
      case 'display':
        return { role, gameCode: code };
      case 'host':
        return { role, gameCode: code, hostCode: secret };
      case 'player':
        return method === 'nickname'
          ? { role, gameCode: code, nickname }
          : { role, gameCode: code, linkCode: secret };
    }
  }

  function join() {
    attempted = true;
    const request = details();
    if (request === null) {
      return;
    }
    submission.run(async () => {
      const access = await app.entry.join(request);
      const destination = { name: 'role', role: access.role, gameCode: access.gameCode } as const;
      if (secretInLink) {
        router.replace(destination);
      } else {
        router.go(destination);
      }
    });
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    join();
  }

  onMount(() => {
    if (secretInLink) {
      join();
    }
  });
</script>

<form class="form" onsubmit={submit} novalidate>
  {#if role === 'display'}
    <p class="hint">{m.join_display_hint()}</p>
  {:else if role === 'host'}
    <p class="hint">{m.join_host_hint()}</p>
  {/if}
  <TextField
    id="{id}-code"
      code
    label={m.field_game_code()}
    bind:value={code}
    autocomplete="off"
    autocapitalize="characters"
    spellcheck={false}
    required
    error={codeMissing ? m.required_field() : undefined}
  />
  {#if role === 'player'}
    <SegmentedControl
      label={m.field_nickname()}
      bind:value={method}
      options={[
        { value: 'nickname', label: m.join_with_nickname() },
        { value: 'link', label: m.join_with_link() },
      ]}
    />
    {#if method === 'nickname'}
      <TextField
        id="{id}-nickname"
        label={m.field_nickname()}
        bind:value={nickname}
        autocomplete="nickname"
        maxlength={MAX_NICKNAME_LENGTH}
        required
        error={nicknameMissing ? m.required_field() : undefined}
      />
    {:else}
      <TextField
        id="{id}-link"
        code
        label={m.field_link_code()}
        bind:value={secret}
        autocomplete="off"
        autocapitalize="characters"
        spellcheck={false}
        required
        hint={m.join_link_hint()}
        error={secretMissing ? m.required_field() : undefined}
      />
    {/if}
  {:else if role === 'host'}
    <TextField
      id="{id}-host"
      code
      label={m.field_host_code()}
      bind:value={secret}
      type="password"
      autocomplete="off"
      autocapitalize="characters"
      spellcheck={false}
      required
      error={secretMissing ? m.required_field() : undefined}
    />
  {/if}
  <ErrorMessage failure={submission.failure} />
  <Button type="submit" busy={submission.busy}>{m.join_button()}</Button>
</form>

<style>
  .form {
    display: grid;
    gap: var(--space-4);
  }

  .hint {
    color: var(--text-muted);
  }
</style>
