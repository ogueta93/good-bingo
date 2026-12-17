<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import { amountOwedCents, heldCardsOf } from '../../../../domain/host-selectors';
  import { isValidNickname, MAX_NICKNAME_LENGTH } from '../../../../domain/host-inputs';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import MoneyIcon from '../../../components/MoneyIcon.svelte';
  import Panel from '../../../components/Panel.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';
  import LinkCodePanel from './LinkCodePanel.svelte';
  import PaperCardForm from './PaperCardForm.svelte';
  import PlayerCard from './PlayerCard.svelte';

  interface Props {
    player: PlayerSummary;
    onback: () => void;
  }

  let { player, onback }: Props = $props();

  const context = host();
  const id = $props.id();
  const cards = $derived(heldCardsOf(context.view, player.id));
  const canRegister = $derived(context.can('registerPaperCard') || context.can('registerLatePaperCard'));
  const renaming = new Submission();
  let nickname = $state(untrack(() => player.nickname));
  let registering = $state(false);
  let confirmingRemove = $state(false);
  let confirmingRelease = $state(false);

  function rename(event: SubmitEvent) {
    event.preventDefault();
    if (isValidNickname(nickname) && nickname.trim() !== player.nickname) {
      renaming.run(() => context.commands.renamePlayer(player.id, nickname));
    }
  }
</script>

<div class="top">
  <Button variant="info" onclick={onback}>{m.back_to_players()}</Button>
</div>

<Panel title={player.nickname}>
  <p class="owed">
    <MoneyIcon />
    {m.player_cards_owed({
      count: player.cards,
      amount: formatMoney(amountOwedCents(context.view, player), locale.current),
    })}
  </p>
  {#if context.can('renamePlayer')}
    <form class="inline" onsubmit={rename} novalidate>
      <TextField
        id="{id}-name"
        label={m.field_player_name()}
        bind:value={nickname}
        maxlength={MAX_NICKNAME_LENGTH}
        autocomplete="off"
        error={isValidNickname(nickname) ? undefined : m.required_field()}
      />
      <ErrorMessage failure={renaming.failure} />
      <Button type="submit" variant="secondary" busy={renaming.busy}>{m.rename_button()}</Button>
    </form>
  {/if}
  <div class="buttons">
    {#if context.can('setResting')}
      <ActionButton variant="secondary" action={() => context.commands.setResting(player.id, !player.resting)}>
        {player.resting ? m.stop_resting_button() : m.rest_button()}
      </ActionButton>
    {/if}
    {#if context.can('releaseRestingCards') && player.resting && player.cards > 0}
      <Button variant="secondary" onclick={() => (confirmingRelease = true)}>{m.release_resting_cards_button()}</Button>
    {/if}
    {#if context.can('removePlayer')}
      <Button variant="danger" onclick={() => (confirmingRemove = true)}>{m.remove_player_button()}</Button>
    {/if}
  </div>
</Panel>

{#if context.can('generateLinkCode')}
  <LinkCodePanel {player} />
{/if}

<Panel title={m.player_cards_title({ count: cards.length })}>
  {#if cards.length === 0}
    <p class="hint">{m.no_cards()}</p>
  {/if}
  {#each cards as held (held.card.id)}
    <PlayerCard card={held.card} {player} />
  {/each}
  {#if canRegister}
    {#if registering}
      <PaperCardForm {player} late={context.can('registerLatePaperCard')} ondone={() => (registering = false)} />
    {:else}
      <Button variant="secondary" icon="sym_scratch_card" onclick={() => (registering = true)}>
        {context.can('registerLatePaperCard') ? m.late_card_button() : m.register_paper_card_button()}
      </Button>
    {/if}
  {/if}
</Panel>

<ConfirmDialog
  bind:open={confirmingRemove}
  title={m.remove_player_confirm_title({ nickname: player.nickname })}
  text={m.remove_player_confirm_text()}
  confirmLabel={m.remove_player_button()}
  onconfirm={async () => {
    await context.commands.removePlayer(player.id);
    onback();
  }}
/>

<ConfirmDialog
  bind:open={confirmingRelease}
  title={m.release_resting_cards_confirm_title({ nickname: player.nickname })}
  text={m.release_resting_cards_confirm_text()}
  confirmLabel={m.release_resting_cards_button()}
  onconfirm={() => context.commands.releaseRestingCards(player.id)}
/>

<style>
  .owed {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .inline {
    display: grid;
    gap: var(--space-2);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .hint {
    color: var(--text-muted);
  }
</style>
