import type { Figure } from '../../../../lib/protocol/Figure';

export class ClaimSelection {
  #chosen = $state<Record<Figure, readonly number[]>>({ line: [], bingo: [] });

  of(figure: Figure): readonly number[] {
    return this.#chosen[figure];
  }

  set(figure: Figure, claims: readonly number[]): void {
    this.#chosen = { ...this.#chosen, [figure]: claims };
  }

  toggle(figure: Figure, claim: number, chosen: boolean): void {
    const current = this.#chosen[figure];
    this.set(figure, chosen ? [...current, claim] : current.filter((id) => id !== claim));
  }
}
