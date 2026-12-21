<script lang="ts">
  import { untrack } from 'svelte';
  import { m } from '../../../../paraglide/messages';
  import type { PlayerSummary } from '../../../../lib/protocol/PlayerSummary';
  import { amountOwedCents, heldCardsOf, randomCardsMax } from '../../../../domain/host-selectors';
  import { isValidNickname, MAX_NICKNAME_LENGTH } from '../../../../domain/nickname';
  import ActionButton from '../../../components/ActionButton.svelte';
  import Button from '../../../components/Button.svelte';
  import ConfirmDialog from '../../../components/ConfirmDialog.svelte';
  import ErrorMessage from '../../../components/ErrorMessage.svelte';
  import NumberField from '../../../components/NumberField.svelte';
  import Panel from '../../../components/Panel.svelte';
  import TextField from '../../../components/TextField.svelte';
  import { formatMoney } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { Submission } from '../../../submission.svelte';
  import { host } from '../host-context';
  import { services } from '../../../services';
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
  const canRegister = $derived(context.can('registerPaperCard') && !player.paid);
  const renaming = new Submission();
  let nickname = $state(untrack(() => player.nickname));
  const scanPreset = services().scanPreset;
  let registering = $state(scanPreset?.opened === false && scanPreset.player === untrack(() => player.id));
  let confirmingRelease = $state(false);
  let confirmingRemove = $state(false);
  const randomMax = $derived(randomCardsMax(context.view, player));
  const canAddRandom = $derived(context.can('addRandomCards') && !player.resting && !player.paid && randomMax > 0);
  let randomCount = $state(1);

  $effect(() => {
    if (randomMax > 0 && randomCount > randomMax) randomCount = randomMax;
  });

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

{#if context.can('renamePlayer')}
  <form class="rename" onsubmit={rename} novalidate>
    <TextField
      id="{id}-name"
      label={m.field_player_name()}
      bind:value={nickname}
      maxlength={MAX_NICKNAME_LENGTH}
      autocomplete="off"
      error={isValidNickname(nickname) ? undefined : m.required_field()}
    />
    <Button type="submit" variant="info" busy={renaming.busy} disabled={nickname.trim() === player.nickname}>
      {m.rename_button()}
    </Button>
  </form>
  <ErrorMessage failure={renaming.failure} />
{:else}
  <h2 class="nickname">{player.nickname}</h2>
{/if}

{#if context.can('setResting') || context.can('removePlayer') || (context.can('releaseRestingCards') && player.resting && player.cards > 0)}
  <div class="buttons">
    {#if context.can('setResting') && !player.paid}
      <ActionButton variant="secondary" icon="rest" action={() => context.commands.setResting(player.id, !player.resting)}>
        {player.resting ? m.stop_resting_button() : m.rest_button()}
      </ActionButton>
    {/if}
    {#if context.can('releaseRestingCards') && player.resting && player.cards > 0}
      <Button variant="secondary" onclick={() => (confirmingRelease = true)}>{m.release_resting_cards_button()}</Button>
    {/if}
    {#if context.can('removePlayer')}
      <Button variant="danger" icon="exit" onclick={() => (confirmingRemove = true)}>{m.remove_player_button()}</Button>
    {/if}
  </div>
{/if}

{#if context.can('generateLinkCode')}
  <LinkCodePanel {player} />
{/if}

<Panel title={m.player_cards_title({ count: cards.length })}>
  <p class="owed">
    {m.player_cards_owed({
      count: player.cards,
      amount: formatMoney(amountOwedCents(context.view, player), locale.current),
    })}
  </p>
  {#if player.paid && context.can('setPaid')}
    <p class="paid">{m.player_paid_detail()}</p>
  {/if}
  {#if canAddRandom || canRegister}
    <div class="card-actions">
      <div class="card-actions-row">
      {#if canAddRandom}
        <div class="random">
          <NumberField id="{id}-random" label={m.random_cards_label()} bind:value={randomCount} min={1} max={randomMax} inline />
          <ActionButton icon="ticket" action={() => context.commands.addRandomCards(player.id, randomCount, randomMax)}>
            {m.random_cards_button({ count: randomCount })}
          </ActionButton>
        </div>
      {/if}
      {#if canRegister}
        <div class="paper">
          <Button variant="info" icon="scratch" onclick={() => (registering = true)}>
            {m.register_paper_card_button()}
          </Button>
        </div>
      {/if}
      </div>
    </div>
  {/if}
  {#if cards.length === 0}
    <p class="hint">{m.no_cards()}</p>
  {/if}
  {#each cards as held (held.card.id)}
    <PlayerCard card={held.card} {player} />
  {/each}
</Panel>

{#if canRegister}
  <PaperCardForm {player} bind:open={registering} />
{/if}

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
  .paid {
    color: var(--neon-gold);
  }

  .owed {
    color: var(--text-muted);
  }

  .card-actions {
    container-type: inline-size;
  }

  .card-actions-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding-bottom: var(--space-3);
    border-bottom: var(--px) solid var(--neon-violet-deep);
  }

  .random + .paper {
    padding-left: var(--space-3);
    border-left: var(--px) solid var(--neon-violet-deep);
  }

  @container (max-width: 34rem) {
    .random + .paper {
      flex-basis: 100%;
      padding: var(--space-3) 0 0;
      border-left: none;
      border-top: var(--px) solid var(--neon-violet-deep);
    }
  }

  .random {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  .rename {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    gap: var(--space-2) var(--space-3);
  }

  .rename > :global(.field) {
    flex: 1 1 14rem;
  }

  .nickname {
    margin: 0;
    color: var(--text-strong);
    font-family: var(--font-pixel);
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
