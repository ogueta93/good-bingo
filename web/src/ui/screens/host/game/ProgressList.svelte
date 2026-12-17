<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import { playersByCloseness } from '../../../../domain/host-selectors';
  import Panel from '../../../components/Panel.svelte';
  import ProgressMeter from '../../../components/ProgressMeter.svelte';
  import { formatPercent } from '../../../i18n/format';
  import { locale } from '../../../i18n/locale.svelte';
  import { host } from '../host-context';

  const context = host();
  const ranked = $derived(playersByCloseness(context.view));
  const lineOpen = $derived(context.view.public.game.lineOpen);
</script>

<Panel title={m.progress_title()}>
  <ol class="list">
    {#each ranked as entry (entry.player.id)}
      <li>
        <p class="name">{entry.player.nickname}</p>
        {#if lineOpen}
          <ProgressMeter label={m.figure_line()} percent={entry.player.progress.line} />
        {/if}
        <ProgressMeter label={m.figure_bingo()} percent={entry.player.progress.bingo} />
        {#if entry.bingoPercent !== null}
          <p class="chance">
            {lineOpen && entry.linePercent !== null
              ? m.chances_line_bingo({
                  line: formatPercent(entry.linePercent, locale.current),
                  bingo: formatPercent(entry.bingoPercent, locale.current),
                })
              : m.chances_bingo({ bingo: formatPercent(entry.bingoPercent, locale.current) })}
          </p>
        {/if}
      </li>
    {/each}
  </ol>
</Panel>

<style>
  .list {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: var(--space-1);
    padding-bottom: var(--space-3);
    border-bottom: 1px solid var(--border-subtle);
  }

  .name {
    color: var(--text-strong);
    font-weight: 700;
  }

  .chance {
    color: var(--text-muted);
    font-size: var(--text-s);
  }
</style>
