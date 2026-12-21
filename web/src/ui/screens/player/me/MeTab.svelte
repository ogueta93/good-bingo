<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import { isValidNickname, MAX_NICKNAME_LENGTH } from '../../../../domain/nickname';
  import { me } from '../../../../domain/player-controls';
  import Button from '../../../components/Button.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import Panel from '../../../components/Panel.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { Submission } from '../../../submission.svelte';
  import { player } from '../player-context';
  import CardStylePicker from './CardStylePicker.svelte';

  const context = player();
  const self = $derived(me(context.view));
  const id = $props.id();
  const renaming = new Submission();
  let nickname = $state(untrack(() => self?.nickname ?? ''));

  function rename(event: SubmitEvent) {
    event.preventDefault();
    if (isValidNickname(nickname) && nickname.trim() !== self?.nickname) {
      renaming.run(() => context.commands.rename(nickname));
    }
  }
</script>

{#if self}
<div class="me">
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
      {:else}
        <p class="hint">{m.change_between_games()}</p>
      {/if}
    </form>
  </Panel>

  <Panel title={m.card_style_title()}>
    <p class="hint">{m.card_style_hint()}</p>
    {#if !context.can('changeCardStyle')}
      <p class="hint">{m.change_between_games()}</p>
    {/if}
    <CardStylePicker
      value={self.cardStyle}
      disabled={!context.can('changeCardStyle')}
      onchange={(style) => context.commands.setCardStyle(style)}
    />
  </Panel>
</div>
{/if}

<style>
  .me {
    display: grid;
    gap: var(--space-4);
    align-items: start;
  }

  .stack {
    display: grid;
    gap: var(--space-2);
  }

  .stack > :global(.button) {
    justify-self: start;
  }

  @media (orientation: landscape) and (min-width: 40rem) {
    .me {
      grid-template-columns: minmax(16rem, 1fr) minmax(0, 2fr);
    }
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .me {
      grid-template-columns: minmax(13rem, 0.7fr) minmax(0, 2fr);
      gap: var(--space-3);
    }
  }

  .hint {
    color: var(--text-muted);
  }
</style>
