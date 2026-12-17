<script lang="ts">
  import { kitSprite } from '../../adapters/asset-kit';

  type Size = 's' | 'm' | 'l' | 'xl';

  interface Props {
    number: number;
    size?: Size;
  }

  let { number, size = 'm' }: Props = $props();

  const SPRITES = ['sym_ball_blank_yellow', 'sym_ball_blank_blue', 'sym_ball_blank_green', 'sym_ball_blank_purple', 'sym_ball_blank'];
  const TONES = ['gold', 'blue', 'green', 'purple', 'white'];

  const decade = $derived(Math.min(Math.floor(number / 10), 8) % SPRITES.length);
  const sprite = $derived(kitSprite(SPRITES[decade] ?? 'sym_ball_blank'));
</script>

<span
  class={['ball', size, TONES[decade], { sprite: Boolean(sprite) }]}
  style:background-image={sprite ? `url(${sprite})` : undefined}
>
  <span class="number">{number}</span>
</span>

<style>
  .ball {
    --size: 2.5rem;
    display: inline-grid;
    place-items: center;
    flex: none;
    width: var(--size);
    height: var(--size);
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, #fff 0 18%, var(--tone) 60%, color-mix(in srgb, var(--tone), #000 35%));
    color: var(--ink-900);
    font-weight: 800;
    font-size: calc(var(--size) * 0.4);
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  .sprite {
    background: center / contain no-repeat;
    image-rendering: pixelated;
  }

  .number {
    display: grid;
    place-items: center;
    width: 58%;
    height: 58%;
    border-radius: 50%;
    background: var(--ink-000);
  }

  .s { --size: 2rem; }
  .m { --size: 2.75rem; }
  .l { --size: 4.5rem; }
  .xl { --size: min(9rem, 30vw, 25vh); }

  .gold { --tone: var(--gold-500); }
  .blue { --tone: var(--blue-500); }
  .green { --tone: var(--green-500); }
  .purple { --tone: #b55088; }
  .white { --tone: var(--ink-200); }
</style>
