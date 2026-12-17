<script lang="ts" module>
  import type { KitPiece } from '../../adapters/asset-kit';

  type Decade = { sprite: KitPiece; tone: string };

  const DECADES: readonly Decade[] = [
    { sprite: 'sym_ball_blank_yellow', tone: 'gold' },
    { sprite: 'sym_ball_blank_blue', tone: 'blue' },
    { sprite: 'sym_ball_blank_green', tone: 'green' },
    { sprite: 'sym_ball_blank_purple', tone: 'purple' },
    { sprite: 'sym_ball_blank', tone: 'white' },
  ];

  export function decadeOf(number: number): Decade {
    return DECADES[Math.min(Math.floor(number / 10), 8) % DECADES.length] ?? DECADES[0]!;
  }
</script>

<script lang="ts">
  import { kitPiece } from '../../adapters/asset-kit';

  type Size = 's' | 'm' | 'l' | 'xl';

  interface Props {
    number: number;
    size?: Size;
  }

  let { number, size = 'm' }: Props = $props();

  const decade = $derived(decadeOf(number));
  const sprite = $derived(kitPiece(decade.sprite));
</script>

<span
  class={['ball', size, decade.tone, { sprite: Boolean(sprite) }]}
  style:background-image={sprite ? `url(${sprite})` : undefined}
>
  <span class="number">{number}</span>
</span>

<style>
  .ball {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #fff 0 18%, var(--tone) 60%, color-mix(in srgb, var(--tone), #000 35%));
    color: var(--ink-900);
    font-family: var(--font-pixel);
    font-weight: 700;
    font-size: calc(var(--size) * 0.3);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  .sprite {
    border-radius: 0;
    background: center / 100% 100% no-repeat;
    image-rendering: pixelated;
  }

  .number {
    display: grid;
    place-items: center;
    width: 56%;
    height: 56%;
    border-radius: 50%;
    background: var(--ink-000);
  }

  .sprite .number {
    background: none;
    transform: translate(-8%, -8%);
  }

  .s { --size: calc(32px * var(--icon)); }
  .m { --size: calc(16 * var(--px)); }
  .l { --size: calc(32 * var(--px)); }
  .xl { --size: calc(32 * round(down, calc(var(--px) * 1.5), 1px)); }

  .gold { --tone: var(--gold-500); }
  .blue { --tone: var(--blue-500); }
  .green { --tone: var(--green-500); }
  .purple { --tone: #b55088; }
  .white { --tone: var(--ink-200); }
</style>
