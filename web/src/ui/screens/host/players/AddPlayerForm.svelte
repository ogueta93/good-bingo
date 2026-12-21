<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { isValidNickname, MAX_NICKNAME_LENGTH } from '../../../../domain/nickname';
  import Button from '../../../components/Button.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import Panel from '../../../components/Panel.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';

  const context = host();
  const id = $props.id();
  const submission = new Submission();
  let nickname = $state('');
  let attempted = $state(false);
  const invalid = $derived(attempted && !isValidNickname(nickname));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    attempted = true;
    if (!isValidNickname(nickname)) {
      return;
    }
    submission.run(async () => {
      await context.commands.addPlayer(nickname);
      nickname = '';
      attempted = false;
    });
  }
</script>

<Panel title={m.add_player_title()}>
  <form class="form" onsubmit={submit} novalidate>
    <TextField
      id="{id}-nickname"
      label={m.field_player_name()}
      bind:value={nickname}
      maxlength={MAX_NICKNAME_LENGTH}
      autocomplete="off"
      hint={m.add_player_hint()}
      error={invalid ? m.required_field() : undefined}
    />
    <ErrorMessage failure={submission.failure} />
    <Button type="submit" busy={submission.busy}>{m.add_player_button()}</Button>
  </form>
</Panel>

<style>
  .form {
    display: grid;
    gap: var(--space-3);
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .form {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
    }

    .form > :global(:not(.button)) {
      grid-column: 1;
    }

    .form > :global(.button) {
      grid-row: 1;
      grid-column: 2;
    }
  }
</style>
