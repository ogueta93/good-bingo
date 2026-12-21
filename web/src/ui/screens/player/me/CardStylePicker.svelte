<script lang="ts">
  import { m } from '../../../../paraglide/messages';
  import type { CardStyle } from '../../../../lib/protocol/CardStyle';
  import { CARD_STYLES } from '../../../../domain/card-styles';
  import CardGrid from '../../../components/CardGrid.svelte';
  import { cardStyleName } from '../../shared/card-style-names';

  interface Props {
    value: CardStyle;
    disabled?: boolean;
    onchange: (style: CardStyle) => void;
  }

  let { value, disabled = false, onchange }: Props = $props();

  const name = $props.id();
  const SAMPLE = [
    [4, null, 23, null, 41, null, 60, 77, null],
    [null, 12, 25, 36, null, 54, null, 78, null],
    [9, 18, null, 39, null, 57, null, null, 88],
  ];
</script>

<fieldset class="picker" {disabled}>
  <legend class="visually-hidden">{m.card_style_title()}</legend>
  {#each CARD_STYLES as style (style)}
    <label class={['option', { selected: style === value }]}>
      <input type="radio" {name} value={style} checked={style === value} onchange={() => onchange(style)} />
      <span class="preview" aria-hidden="true">
        <CardGrid layout={SAMPLE} label={cardStyleName(style)} drawn={[4, 25, 57]} marks={[4]} cardStyle={style} />
      </span>
      <span class="name">{cardStyleName(style)}</span>
    </label>
  {/each}
</fieldset>

<style>
  .picker {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    border: 0;
  }

  @media (orientation: landscape) and (max-height: 32rem) {
    .picker {
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 7.5rem), 1fr));
      gap: var(--space-2);
    }
  }

  .option {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-1);
    cursor: pointer;
    box-shadow: 0 0 0 var(--px) var(--border-subtle);
  }

  .picker:disabled .option {
    cursor: not-allowed;
    opacity: 0.45;
  }

  .picker:disabled .option.selected {
    opacity: 1;
  }

  .option.selected {
    box-shadow:
      0 0 0 var(--px) var(--neon-cyan),
      0 0 calc(4 * var(--px)) var(--neon-cyan-glow);
  }

  .option:has(input:focus-visible) {
    outline: 3px solid var(--focus-ring);
    outline-offset: 2px;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .preview {
    pointer-events: none;
  }

  .preview :global(.cell) {
    min-height: 0;
    aspect-ratio: 1;
  }

  .name {
    color: var(--text-strong);
    font-family: var(--font-pixel);
    font-size: var(--text-s);
    text-align: center;
  }

  .selected .name {
    color: var(--neon-cyan);
  }
</style>
