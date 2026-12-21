<script lang="ts">
  import { m } from '../../../../../paraglide/messages';
  import { gridSegments, type Point, type Quad } from '../../../../../domain/card-geometry';

  interface Props {
    picture: ImageBitmap;
    corners: Quad;
  }

  let { picture, corners = $bindable() }: Props = $props();

  const MAGNIFIER_SIZE = 128;
  const MAGNIFIED_SHARE = 0.08;
  const KEY_STEP_SHARE = 0.005;

  let view: HTMLCanvasElement | undefined = $state();
  let magnifier: HTMLCanvasElement | undefined = $state();
  let overlay: SVGSVGElement | undefined = $state();
  let dragging = $state<number | null>(null);

  const side = $derived(Math.max(picture.width, picture.height));
  const handleRadius = $derived(side * 0.022);
  const segments = $derived(gridSegments(corners));
  const outline = $derived(corners.map((corner) => `${corner.x},${corner.y}`).join(' '));
  const active = $derived(dragging === null ? null : corners[dragging]!);
  const magnifierOnLeft = $derived(active !== null && active.x > picture.width / 2);

  $effect(() => {
    if (view === undefined) {
      return;
    }
    const scale = Math.min(1, 1600 / side);
    view.width = Math.round(picture.width * scale);
    view.height = Math.round(picture.height * scale);
    view.getContext('2d')?.drawImage(picture, 0, 0, view.width, view.height);
  });

  $effect(() => {
    if (magnifier === undefined || active === null) {
      return;
    }
    const context = magnifier.getContext('2d');
    if (context === null) {
      return;
    }
    const region = side * MAGNIFIED_SHARE;
    context.fillStyle = 'rgb(5 3 16)';
    context.fillRect(0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE);
    context.drawImage(picture, active.x - region / 2, active.y - region / 2, region, region, 0, 0, MAGNIFIER_SIZE, MAGNIFIER_SIZE);
    context.strokeStyle = '#ffe066';
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(MAGNIFIER_SIZE / 2, 0);
    context.lineTo(MAGNIFIER_SIZE / 2, MAGNIFIER_SIZE);
    context.moveTo(0, MAGNIFIER_SIZE / 2);
    context.lineTo(MAGNIFIER_SIZE, MAGNIFIER_SIZE / 2);
    context.stroke();
  });

  function toPicture(event: PointerEvent): Point | null {
    const matrix = overlay?.getScreenCTM();
    if (!overlay || !matrix) {
      return null;
    }
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return clamp(point);
  }

  function clamp(point: Point): Point {
    return {
      x: Math.min(picture.width, Math.max(0, point.x)),
      y: Math.min(picture.height, Math.max(0, point.y)),
    };
  }

  function move(index: number, point: Point) {
    corners = corners.map((corner, position) => (position === index ? point : corner)) as unknown as Quad;
  }

  function onpointerdown(index: number, event: PointerEvent & { currentTarget: SVGElement }) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging = index;
  }

  function onpointermove(index: number, event: PointerEvent) {
    if (dragging !== index) {
      return;
    }
    const point = toPicture(event);
    if (point !== null) {
      move(index, point);
    }
  }

  function onkeydown(index: number, event: KeyboardEvent) {
    const step = side * KEY_STEP_SHARE;
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: -step, y: 0 },
      ArrowRight: { x: step, y: 0 },
      ArrowUp: { x: 0, y: -step },
      ArrowDown: { x: 0, y: step },
    };
    const offset = offsets[event.key];
    if (offset === undefined) {
      return;
    }
    event.preventDefault();
    const corner = corners[index]!;
    move(index, clamp({ x: corner.x + offset.x, y: corner.y + offset.y }));
  }
</script>

<div class="stage">
  <div class="frame" style:--ratio={picture.width / picture.height}>
    <canvas bind:this={view} class="picture" aria-label={m.scanner_picture_label()}></canvas>
    <svg bind:this={overlay} viewBox="0 0 {picture.width} {picture.height}" preserveAspectRatio="xMidYMid meet">
      <polygon class="outline" points={outline} />
      {#each segments as segment, index (index)}
        <line x1={segment.from.x} y1={segment.from.y} x2={segment.to.x} y2={segment.to.y} />
      {/each}
      {#each corners as corner, index (index)}
        <g
          class="handle"
          class:dragging={dragging === index}
          role="button"
          tabindex="0"
          aria-label={m.scanner_corner_label({ corner: index + 1 })}
          onpointerdown={(event) => onpointerdown(index, event)}
          onpointermove={(event) => onpointermove(index, event)}
          onpointerup={() => (dragging = null)}
          onpointercancel={() => (dragging = null)}
          onkeydown={(event) => onkeydown(index, event)}
        >
          <circle class="hit" cx={corner.x} cy={corner.y} r={handleRadius * 2.4} />
          <circle class="dot" cx={corner.x} cy={corner.y} r={handleRadius} />
        </g>
      {/each}
    </svg>
    {#if active !== null}
      <canvas
        class="magnifier"
        class:left={magnifierOnLeft}
        bind:this={magnifier}
        width={MAGNIFIER_SIZE}
        height={MAGNIFIER_SIZE}
        aria-hidden="true"
      ></canvas>
    {/if}
  </div>
</div>
<p class="hint">{m.scanner_adjust_hint()}</p>

<style>
  .stage {
    display: grid;
    flex: 1;
    place-items: center;
    min-height: 0;
    container-type: size;
  }

  .frame {
    position: relative;
    display: grid;
    width: min(100cqw, calc(100cqh * var(--ratio)));
    aspect-ratio: var(--ratio);
    margin-inline: auto;
    background: rgb(5 3 16);
    border-radius: var(--radius-s);
    overflow: hidden;
    touch-action: none;
  }

  .picture,
  svg {
    grid-area: 1 / 1;
    width: 100%;
    height: 100%;
  }

  .outline {
    fill: rgb(255 224 102 / 10%);
    stroke: var(--neon-gold);
    stroke-width: 3px;
    vector-effect: non-scaling-stroke;
  }

  line {
    stroke: var(--neon-gold);
    stroke-width: 1.5px;
    vector-effect: non-scaling-stroke;
  }

  .handle {
    cursor: grab;
    outline: none;
  }

  .handle.dragging {
    cursor: grabbing;
  }

  .hit {
    fill: transparent;
  }

  .dot {
    fill: rgb(255 63 164 / 35%);
    stroke: var(--neon-pink);
    stroke-width: 3px;
    vector-effect: non-scaling-stroke;
  }

  .handle:focus-visible .dot {
    stroke: var(--neon-cyan);
    stroke-width: 4px;
  }

  .magnifier {
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);
    width: 7rem;
    height: 7rem;
    border: var(--border-width) solid var(--neon-gold);
    border-radius: 50%;
    pointer-events: none;
  }

  .magnifier.left {
    right: auto;
    left: var(--space-2);
  }

  .hint {
    margin: 0;
    color: var(--text-muted);
  }
</style>
