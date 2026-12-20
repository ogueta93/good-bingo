import type { CardStyle } from '../lib/protocol/CardStyle';
import type { Command } from '../lib/protocol/Command';
import type { Figure } from '../lib/protocol/Figure';
import type { MarkingPlan } from '../domain/marking';
import { cleanNickname, isValidNickname } from '../domain/nickname';
import { InvalidInputError } from './failure';
import type { CommandSender } from './host-commands';

export interface PlayerSender extends CommandSender {
  leaveSession(command: Command): Promise<void>;
}

export class PlayerCommands {
  constructor(
    private readonly sender: PlayerSender,
    private readonly player: () => number | null,
  ) {}

  quickPick(count: number, max: number): Promise<void> {
    return this.checked(Number.isInteger(count) && count >= 1 && count <= max, { type: 'quickPick', player: null, count });
  }

  reserve(card: number): Promise<void> {
    return this.sender.send({ type: 'reserveCard', card });
  }

  release(card: number): Promise<void> {
    return this.sender.send({ type: 'releaseCard', card });
  }

  async toggle(plan: MarkingPlan): Promise<void> {
    const { kind: type, number } = plan;
    await Promise.all(plan.cards.map((card) => this.sender.send({ type, card, number })));
  }

  claim(card: number, figure: Figure): Promise<void> {
    return this.sender.send({ type: 'claim', card, figure });
  }

  rename(nickname: string): Promise<void> {
    return this.forMe((player) =>
      this.checked(isValidNickname(nickname), { type: 'renamePlayer', player, nickname: cleanNickname(nickname) }),
    );
  }

  setCardStyle(style: CardStyle): Promise<void> {
    return this.forMe((player) => this.sender.send({ type: 'setCardStyle', player, style }));
  }

  setResting(resting: boolean): Promise<void> {
    return this.forMe((player) => this.sender.send({ type: 'setResting', player, resting }));
  }

  leaveSession(): Promise<void> {
    return this.forMe((player) => this.sender.leaveSession({ type: 'removePlayer', player }));
  }

  private forMe(run: (player: number) => Promise<void>): Promise<void> {
    const player = this.player();
    return player === null ? Promise.reject(new InvalidInputError()) : run(player);
  }

  private checked(valid: boolean, command: Command): Promise<void> {
    return valid ? this.sender.send(command) : Promise.reject(new InvalidInputError());
  }
}
