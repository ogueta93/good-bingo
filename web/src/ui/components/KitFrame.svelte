<script lang="ts" module>
  import type { Edges, FramePiece, KitFrameImage } from '../../adapters/asset-kit';

  export type Tone = 'green' | 'orange' | 'gray' | 'pink' | 'blue' | 'red' | 'felt' | 'sign';
  export type FrameState = 'hover' | 'pressed' | 'disabled';

  function scaled(edges: Edges): string {
    return [edges.top, edges.right, edges.bottom, edges.left].map((edge) => `calc(${edge} * var(--frame-px))`).join(' ');
  }

  export function frameStyle(frame: KitFrameImage, suffix = ''): Record<string, string> {
    const { slice } = frame;
    return {
      [`--frame-image${suffix}`]: `url("${frame.url}")`,
      [`--frame-slice${suffix}`]: `${slice.top} ${slice.right} ${slice.bottom} ${slice.left}${frame.fill ? ' fill' : ''}`,
      [`--frame-width${suffix}`]: scaled(slice),
      [`--frame-padding${suffix}`]: scaled(frame.inset),
      [`--frame-repeat${suffix}`]: frame.repeat,
      [`--frame-min-height${suffix}`]: `calc(${slice.top + slice.bottom} * var(--frame-px))`,
      [`--frame-min-width${suffix}`]: `calc(${slice.left + slice.right} * var(--frame-px))`,
    };
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { kitFrame } from '../../adapters/asset-kit';

  interface Props {
    piece?: FramePiece;
    tone: Tone;
    as?: string;
    hollow?: boolean;
    scale?: 1 | 2;
    states?: Partial<Record<FrameState, FramePiece>>;
    class?: ClassValue;
    children?: Snippet;
    [attribute: string]: unknown;
  }

  let { piece, tone, as = 'div', hollow = false, scale = 1, states = {}, class: className, children, ...rest }: Props = $props();

  const frame = $derived(piece ? kitFrame(piece) : undefined);

  const style = $derived.by(() => {
    if (!frame) {
      return '';
    }
    const vars: Record<string, string> = { '--frame-px': `calc(var(--px) * ${scale})`, ...frameStyle(frame) };
    for (const [state, statePiece] of Object.entries(states)) {
      const stateFrame = kitFrame(statePiece);
      Object.assign(vars, frameStyle(stateFrame ?? frame, `-${state}`));
    }
    return Object.entries(vars)
      .map(([name, value]) => `${name}: ${value}`)
      .join('; ');
  });
</script>

<svelte:element
  this={as}
  {...rest}
  class={['frame', `tone-${tone}`, frame ? 'frame-kit' : 'frame-css', { hollow }, className]}
  {style}
>
  {@render children?.()}
</svelte:element>

<style>
  @layer frame {
    .frame {
      position: relative;
    }

    .frame-kit {
      border-style: solid;
      border-width: 0;
      border-image-source: var(--frame-image);
      border-image-slice: var(--frame-slice);
      border-image-width: var(--frame-width);
      border-image-repeat: var(--frame-repeat);
      padding: var(--frame-padding);
      min-height: var(--frame-min-height);
      min-width: var(--frame-min-width);
      background: none;
    }

    .frame-kit:hover:not(:disabled, [aria-disabled='true']) {
      border-image-source: var(--frame-image-hover, var(--frame-image));
    }

    .frame-kit:active:not(:disabled, [aria-disabled='true']) {
      border-image-source: var(--frame-image-pressed, var(--frame-image));
      border-image-slice: var(--frame-slice-pressed, var(--frame-slice));
      border-image-width: var(--frame-width-pressed, var(--frame-width));
      padding: var(--frame-padding-pressed, var(--frame-padding));
    }

    .frame-kit:is(:disabled, [aria-disabled='true']) {
      border-image-source: var(--frame-image-disabled, var(--frame-image));
    }

    .frame-css {
      --step: var(--px);
      padding: calc(3 * var(--px)) calc(4 * var(--px)) calc(4 * var(--px));
      border: var(--px) solid var(--ink-900);
      background: var(--plate);
      box-shadow:
        inset var(--px) var(--px) 0 var(--plate-light),
        inset 0 calc(-2 * var(--px)) 0 var(--plate-shade);
      clip-path: polygon(
        var(--step) 0,
        calc(100% - var(--step)) 0,
        calc(100% - var(--step)) var(--step),
        100% var(--step),
        100% calc(100% - var(--step)),
        calc(100% - var(--step)) calc(100% - var(--step)),
        calc(100% - var(--step)) 100%,
        var(--step) 100%,
        var(--step) calc(100% - var(--step)),
        0 calc(100% - var(--step)),
        0 var(--step),
        var(--step) var(--step)
      );
    }

    .frame-css.hollow {
      border-color: var(--plate);
      background: var(--surface-panel);
      box-shadow:
        inset var(--px) var(--px) 0 var(--ink-900),
        inset calc(-1 * var(--px)) calc(-1 * var(--px)) 0 var(--plate-shade);
    }

    .frame-css:hover:not(:disabled, [aria-disabled='true'], .hollow) {
      box-shadow:
        inset var(--px) calc(2 * var(--px)) 0 var(--plate-light),
        inset 0 calc(-2 * var(--px)) 0 var(--plate-shade);
    }

    .frame-css:active:not(:disabled, [aria-disabled='true'], .hollow) {
      box-shadow:
        inset var(--px) var(--px) 0 var(--plate-shade),
        inset 0 calc(-1 * var(--px)) 0 var(--plate-light);
    }

    .frame-css:is(:disabled, [aria-disabled='true']) {
      filter: grayscale(0.8) brightness(0.8);
    }
  }
</style>
