<script lang="ts">
  import { tick, untrack } from 'svelte';
  import type { SessionState } from '../../../domain/session-state';
  import type { SessionView } from '../../../lib/protocol/SessionView';
  import type { SettlementView } from '../../../lib/protocol/SettlementView';
  import { callouts } from '../../../domain/callouts';
  import { holdRejections, type Callout, type RejectedCallout } from '../../../domain/callouts';
  import { pendingClaimants } from '../../../domain/display';
  import { announcements, type VoiceLanguage } from '../../../domain/sounds';
  import { figuresToSummarize } from '../../../domain/payouts';
  import { DRUM_ROLL_HIT_MS, GALA_REVEAL_MS, type GalaCue } from '../../../domain/gala';
  import type { Figure } from '../../../lib/protocol/Figure';
  import { m } from '../../../paraglide/messages';
  import SettlementPanel from '../shared/SettlementPanel.svelte';
  import { nicknameOf } from '../../../domain/nickname';
  import { locale } from '../../i18n/locale.svelte';
  import { services } from '../../services';
  import FloatingAnnouncement, { type Rejection } from './FloatingAnnouncement.svelte';
  import DrawView from './DrawView.svelte';
  import AwardsGala from './gala/AwardsGala.svelte';
  import InviteView from './InviteView.svelte';
  import WinningCards from './WinningCards.svelte';
  import { ballCallDelayMs } from './draw-sounds.svelte';

  interface Props {
    session: SessionState;
    online: boolean;
  }

  let { session, online }: Props = $props();

  const sound = services().displaySound;
  const view = $derived(session.view);
  const game = $derived(view.public.game);
  const REJECTION_SHOWN_MS = 6000;
  const CONGRATS_MS: Record<Figure, number> = { line: 4500, bingo: 8000 };

  let previous: SessionView | null = null;
  let held: readonly RejectedCallout[] = [];
  let rejections = $state.raw<Rejection[]>([]);
  let celebrations = $state.raw<readonly { figure: Figure; game: number }[]>([]);
  const celebrating = $derived(celebrations[0]?.game === game.number ? celebrations[0].figure : null);

  $effect(() => {
    const next = view;
    if (!online) {
      previous = null;
      held = [];
      return;
    }
    const language: VoiceLanguage = locale.current;
    const round = holdRejections(callouts(previous, next), held, pendingClaimants(next).length > 0);
    held = round.held;
    const waiting = new Set(previous ? pendingClaimants(previous).map(({ claim }) => claim.figure) : []);
    const items = announcements([...round.others, ...round.released], waiting);
    untrack(() => sound.announce(items, language, ballCallDelayMs()));
    untrack(() => {
      round.others.forEach((callout) => announce(callout, next.public.game.number));
      if (round.released.length > 0) showRejections(round.released);
    });
    previous = next;
  });

  $effect(() => {
    const playing = online && !view.public.closed && game.phase !== 'drawing';
    untrack(() => sound.backgroundMusic(playing));
  });

  $effect(() => () => sound.backgroundMusic(false));

  $effect(() => {
    const gala = online && view.public.closed && view.public.gala !== null;
    untrack(() => sound.galaMusic(gala));
  });

  $effect(() => () => sound.galaMusic(false));

  function galaCue(cue: GalaCue) {
    if (cue === 'suspense') setTimeout(() => sound.effect('drum-roll'), GALA_REVEAL_MS - DRUM_ROLL_HIT_MS);
    else sound.effect('fanfare');
    if (cue === 'champion') sound.effect('bingo-won');
  }

  $effect(() => {
    const language: VoiceLanguage = locale.current;
    untrack(() => sound.prepare(language));
  });

  function announce(callout: Callout, gameNumber: number) {
    if (callout.kind === 'won') {
      celebrate(callout.figure, gameNumber);
    }
  }

  function celebrate(figure: Figure, gameNumber: number) {
    const entry = { figure, game: gameNumber };
    celebrations = [...celebrations, entry];
    if (celebrations.length === 1) play(entry);
  }

  function play(entry: { figure: Figure }) {
    setTimeout(() => {
      celebrations = celebrations.slice(1);
      if (celebrations[0]) play(celebrations[0]);
    }, CONGRATS_MS[entry.figure]);
  }

  const EXPELLED_SHOWN_MS = 6000;
  let expelled = $state.raw<string[]>([]);
  let announcedNotice: SessionState['notice'] = null;

  const EXTRA_POT_SHOWN_MS = 6000;
  let extraPot = $state<number | null>(null);
  let extraPotTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const notice = session.notice;
    if (!notice || notice === announcedNotice || notice.kind !== 'extraPotChanged') return;
    announcedNotice = notice;
    extraPot = notice.amountCents;
    clearTimeout(extraPotTimer);
    extraPotTimer = setTimeout(() => (extraPot = null), EXTRA_POT_SHOWN_MS);
  });

  const ABORTED_SHOWN_MS = 8000;
  let aborted = $state<number | null>(null);
  let abortedTimer: ReturnType<typeof setTimeout> | undefined;

  $effect(() => {
    const notice = session.notice;
    if (!notice || notice === announcedNotice || notice.kind !== 'gameAborted') return;
    announcedNotice = notice;
    aborted = notice.game;
    clearTimeout(abortedTimer);
    abortedTimer = setTimeout(() => (aborted = null), ABORTED_SHOWN_MS);
  });

  $effect(() => {
    const notice = session.notice;
    if (!notice || notice === announcedNotice || notice.kind !== 'playerExpelled') return;
    announcedNotice = notice;
    const nickname = notice.nickname;
    untrack(() => (expelled = [...expelled, nickname]));
    setTimeout(() => {
      expelled = expelled.filter((shown) => shown !== nickname);
    }, EXPELLED_SHOWN_MS);
  });

  function showRejections(released: readonly Rejection[]) {
    rejections = [...rejections, ...released];
    setTimeout(() => {
      rejections = rejections.filter((shown) => !released.includes(shown));
    }, REJECTION_SHOWN_MS);
  }


  const REFIT_DELAY_MS = 120;

  let finished = $state<HTMLElement>();
  let settlementBox = $state<HTMLElement>();
  let summarized = $state.raw<Figure[]>([]);

  async function fitSettlement(area: HTMLElement, box: HTMLElement, candidates: readonly Figure[]) {
    summarized = [];
    for (const figure of candidates) {
      await tick();
      if (box.scrollHeight <= area.clientHeight) return;
      summarized = [...summarized, figure];
    }
  }

  const payoutsKey = $derived(JSON.stringify(game.settlement?.payouts ?? null));

  $effect(() => {
    const area = finished;
    const box = settlementBox;
    const payouts = JSON.parse(payoutsKey) as SettlementView['payouts'] | null;
    if (!area || !box || !payouts) return;
    const candidates = figuresToSummarize(payouts);
    untrack(() => fitSettlement(area, box, candidates));
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => fitSettlement(area, box, candidates), REFIT_DELAY_MS);
    });
    observer.observe(area);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  });
</script>

<div class="display">
  <FloatingAnnouncement {view} {rejections} {expelled} {extraPot} {aborted} {celebrating} />

  {#if view.public.closed && view.public.gala}
    <AwardsGala gala={view.public.gala} nicknameOf={(player) => nicknameOf(view, player)} oncue={galaCue} />
  {:else if view.public.closed}
    <p class="closed">{m.session_closed()}</p>
  {:else if game.phase === 'cardSelection'}
    <InviteView {view} />
  {:else}
    {#if game.phase === 'finished' && game.settlement}
      <div class="finished" bind:this={finished}>
        <div class="winners">
          <WinningCards {view} />
        </div>
        <div class="settlement" bind:this={settlementBox}>
          <SettlementPanel
            settlement={game.settlement}
            gameNumber={game.number}
            nicknameOf={(player) => nicknameOf(view, player)}
            {summarized}
          />
        </div>
      </div>
    {:else}
      <DrawView {view} />
    {/if}
  {/if}
</div>

<style>
  .display {
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }

  .display > :global(*) {
    flex-shrink: 0;
  }

  .display > :global(.draw),
  .display > :global(.invite),
  .display > :global(.gala),
  .display > .finished {
    flex: 1 1 0;
  }

  .finished {
    display: grid;
    gap: var(--space-4);
    min-height: 0;
    overflow: hidden;
  }

  .settlement {
    --payout-text: clamp(var(--text-s), 1.15vw, 1.75rem);

    padding: var(--space-3);
  }

  .settlement :global(.payout) {
    width: clamp(24rem, 34vw, 46rem);
  }

  .winners {
    align-self: stretch;
    min-height: 0;
    overflow: hidden;
  }

  @media (min-width: 64rem) and (orientation: landscape) {
    .finished {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
    }
  }

  .closed {
    color: var(--text-muted);
    font-size: var(--text-xl);
  }
</style>
