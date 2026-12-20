import type { Action } from 'svelte/action';

export type FitListener = (capacity: number) => void;

function columnsOf(style: CSSStyleDeclaration): number {
  return style.display.includes('grid') ? Math.max(1, style.gridTemplateColumns.split(' ').filter(Boolean).length) : 1;
}

function outerHeight(element: HTMLElement): number {
  const style = getComputedStyle(element);
  return element.getBoundingClientRect().height + parseFloat(style.marginTop) + parseFloat(style.marginBottom);
}

export function capacityOf(box: HTMLElement): number | null {
  const list = box.firstElementChild as HTMLElement | null;
  const first = list?.firstElementChild as HTMLElement | null;
  if (!list || !first) return null;
  const style = getComputedStyle(list);
  const columns = columnsOf(style);
  const gap = parseFloat(style.rowGap) || 0;
  const row = first.getBoundingClientRect().height;
  if (row <= 0) return null;
  const rows = Math.ceil(list.children.length / columns);
  const used = rows * row + Math.max(0, rows - 1) * gap;
  const overhead = outerHeight(list) - used;
  const fitting = Math.floor((box.clientHeight - overhead + gap) / (row + gap));
  return Math.max(1, fitting) * columns;
}

export const fitRows: Action<HTMLElement, FitListener> = (box, listener) => {
  let notify = listener;
  let last: number | null = null;
  const measure = () => {
    const capacity = capacityOf(box);
    if (capacity !== null && capacity !== last) {
      last = capacity;
      notify(capacity);
    }
  };
  const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
  resize?.observe(box);
  const mutations = new MutationObserver(measure);
  mutations.observe(box, { childList: true, subtree: true });
  measure();
  return {
    update(next) {
      notify = next;
    },
    destroy() {
      resize?.disconnect();
      mutations.disconnect();
    },
  };
};
