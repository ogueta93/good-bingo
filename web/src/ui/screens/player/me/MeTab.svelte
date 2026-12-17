<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import { isValidNickname, MAX_NICKNAME_LENGTH } from '../../../../domain/nickname';
  import { me } from '../../../../domain/player-controls';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import Panel from '../../../components/Panel.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { Submission } from '../../../submission.svelte';
  import { player } from '../player-context';

  const context = player();
  const self = $derived(me(context.view));
  const id = $props.id();
  const renaming = new Submission();
  let nickname = $state(untrack(() => self?.nickname ?? ''));
  let confirmingLeave = $state(false);

  function rename(event: SubmitEvent) {
    event.preventDefault();
    if (isValidNickname(nickname) && nickname.trim() !== self?.nickname) {
      renaming.run(() => context.commands.rename(nickname));
    }
  }

  async function leaveSession() {
    await context.commands.leaveSession();
    context.onleft();
  }
</script>

{#if self}
  <Panel title={m.me_title()}>
    <form class="stack" onsubmit={rename} novalidate>
      <TextField
        id="{id}-name"
        label={m.field_player_name()}
        bind:value={nickname}
        maxlength={MAX_NICKNAME_LENGTH}
        autocomplete="nickname"
        disabled={!context.can('rename')}
        error={isValidNickname(nickname) ? undefined : m.required_field()}
      />
      <ErrorMessage failure={renaming.failure} />
      {#if context.can('rename')}
        <Button type="submit" variant="secondary" busy={renaming.busy}>{m.rename_button()}</Button>
      {/if}
    </form>
  </Panel>

  <Panel title={m.resting_title()}>
    {#if self.resting}
      <p class="notice">{m.resting_notice()}</p>
    {/if}
    {#if context.can('rest')}
      <ActionButton variant="secondary" action={() => context.commands.setResting(!self.resting)}>
        {self.resting ? m.stop_rest_me_button() : m.rest_me_button()}
      </ActionButton>
    {:else}
      <p class="hint">{m.rest_only_selection()}</p>
    {/if}
  </Panel>

  <Panel title={m.leave_title()} tone="red">
    <p class="hint">{m.leave_device_hint()}</p>
    <Button variant="secondary" onclick={context.leaveDevice}>{m.leave_device_button()}</Button>
    <p class="hint">{m.leave_session_hint()}</p>
    {#if context.can('leaveSession')}
      <Button variant="danger" onclick={() => (confirmingLeave = true)}>{m.leave_session_button()}</Button>
    {:else}
      <p class="hint">{m.leave_session_unavailable()}</p>
    {/if}
  </Panel>

  <ConfirmDialog
    bind:open={confirmingLeave}
    title={m.leave_session_title()}
    text={m.leave_session_text()}
    confirmLabel={m.leave_session_button()}
    onconfirm={leaveSession}
  />
{/if}

<style>
  .stack {
    display: grid;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }

  .notice {
    color: var(--warning);
  }
</style>
