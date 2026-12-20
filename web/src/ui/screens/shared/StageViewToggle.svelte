<script lang="ts">
  import { m } from '../../../paraglide/messages';
  import Button from '../../components/Button.svelte';
  import type { IconName } from '../../components/pixel-icons';
  import { stageView, type StageView } from '../../game-views.svelte';

  interface Props {
    withStandings?: boolean;
  }

  let { withStandings = false }: Props = $props();

  const STAGE_VIEWS: { value: StageView; icon: IconName; label: () => string }[] = [
    { value: 'drum', icon: 'ball', label: () => m.stage_view_drum() },
    { value: 'board', icon: 'board', label: () => m.stage_view_board() },
    { value: 'standings', icon: 'winner', label: () => m.stage_view_standings() },
  ];
  const offered = $derived(STAGE_VIEWS.filter((option) => withStandings || option.value !== 'standings'));
</script>

<div class="group" role="group" aria-label={m.stage_view_label()}>
  {#each offered as option (option.value)}
    <Button
      size="small"
      variant={stageView.current === option.value ? 'info' : 'secondary'}
      icon={option.icon}
      iconOnly
      aria-pressed={stageView.current === option.value}
      onclick={() => (stageView.current = option.value)}
    >
      {option.label()}
    </Button>
  {/each}
</div>

<style>
  .group {
    display: flex;
    gap: var(--space-1);
  }

  .group :global(.button) {
    min-height: 2rem;
    min-width: 2rem;
    padding: var(--space-1);
  }
</style>
