<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { GalaView } from '../../../../lib/protocol/GalaView';
  import {
    GALA_TRANSITION_MS,
    galaSteps,
    stepDurationMs,
    transitionInto,
    type GalaCue,
    type GalaTransition,
  } from '../../../../domain/gala';
  import AwardScreen from './AwardScreen.svelte';
  import GalaCurtain from './GalaCurtain.svelte';
  import GalaIntro from './GalaIntro.svelte';
  import GalaPodium from './GalaPodium.svelte';
  import GalaStage from './GalaStage.svelte';

  interface Props {
    gala: GalaView;
    nicknameOf: (player: number) => string;
    oncue?: (cue: GalaCue) => void;
  }

  let { gala, nicknameOf, oncue }: Props = $props();

  const steps = $derived(galaSteps(gala));
  const reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let index = $state(0);
  let curtain = $state<{ id: number; kind: GalaTransition | 'fade' } | null>(null);
  let timers: ReturnType<typeof setTimeout>[] = [];
  const step = $derived(steps[index]!);

  $effect(() => {
    const duration = stepDurationMs(step);
    const next = index + 1;
    if (duration === null) return;
    const timer = setTimeout(() => advance(next), duration - GALA_TRANSITION_MS / 2);
    return () => clearTimeout(timer);
  });

  function advance(next: number) {
    curtain = { id: next, kind: reducedMotion ? 'fade' : transitionInto(next) };
    timers.push(
      setTimeout(() => (index = next), GALA_TRANSITION_MS / 2),
      setTimeout(() => (curtain = null), GALA_TRANSITION_MS),
    );
  }

  onDestroy(() => timers.forEach(clearTimeout));
</script>

<div class="gala">
  <GalaStage>
    {#key index}
      {#if step.kind === 'intro'}
        <GalaIntro />
      {:else if step.kind === 'award'}
        <AwardScreen award={step.award} {nicknameOf} {oncue} />
      {:else}
        <GalaPodium podium={gala.podium} {nicknameOf} {oncue} />
      {/if}
    {/key}
  </GalaStage>
  {#if curtain}
    {#key curtain.id}
      <GalaCurtain kind={curtain.kind} />
    {/key}
  {/if}
</div>

<style>
  .gala {
    position: relative;
    height: 100%;
    min-height: 0;
    overflow: hidden;
  }
</style>
