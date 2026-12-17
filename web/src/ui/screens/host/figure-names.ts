import { m } from '../../../paraglide/messages';
import type { Figure } from '../../../lib/protocol/Figure';
import type { GamePhase } from '../../../lib/protocol/GamePhase';

const FIGURES: Record<Figure, () => string> = {
  line: () => m.figure_line(),
  bingo: () => m.figure_bingo(),
};

const PHASES: Record<GamePhase, () => string> = {
  cardSelection: () => m.phase_cardSelection(),
  drawing: () => m.phase_drawing(),
  paused: () => m.phase_paused(),
  finished: () => m.phase_finished(),
};

export function figureName(figure: Figure): string {
  return FIGURES[figure]();
}

export function phaseName(phase: GamePhase): string {
  return PHASES[phase]();
}
