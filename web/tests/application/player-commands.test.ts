import { describe, expect, it } from 'vitest';
import { InvalidInputError } from '../../src/application/failure';
import { PlayerCommands, type PlayerSender } from '../../src/application/player-commands';
import type { Command } from '../../src/lib/protocol/Command';

class RecordingSender implements PlayerSender {
  readonly sent: Command[] = [];
  readonly left: Command[] = [];
  failOn: ((command: Command) => boolean) | null = null;

  async send(command: Command): Promise<void> {
    this.sent.push(command);
    if (this.failOn?.(command)) {
      throw new Error('refused');
    }
  }

  async leaveSession(command: Command): Promise<void> {
    this.left.push(command);
  }
}

function setup(me: number | null = 3) {
  const sender = new RecordingSender();
  return { sender, commands: new PlayerCommands(sender, () => me) };
}

describe('player commands', () => {
  it('builds the protocol command for each intention', async () => {
    const { sender, commands } = setup();
    await commands.quickPick(2, 5);
    await commands.reserve(14);
    await commands.release(14);
    await commands.claim(21, 'line');
    await commands.rename('  Ana María ');
    await commands.setCardStyle('arcade');
    await commands.setResting(true);
    await commands.leaveSession();
    expect(sender.sent).toEqual([
      { type: 'quickPick', player: null, count: 2 },
      { type: 'reserveCard', card: 14 },
      { type: 'releaseCard', card: 14 },
      { type: 'claim', card: 21, figure: 'line' },
      { type: 'renamePlayer', player: 3, nickname: 'Ana María' },
      { type: 'setCardStyle', player: 3, style: 'arcade' },
      { type: 'setResting', player: 3, resting: true },
    ]);
    expect(sender.left).toEqual([{ type: 'removePlayer', player: 3 }]);
  });

  it.each([
    ['zero cards', (c: PlayerCommands) => c.quickPick(0, 5)],
    ['more cards than allowed', (c: PlayerCommands) => c.quickPick(6, 5)],
    ['a fraction of a card', (c: PlayerCommands) => c.quickPick(1.5, 5)],
    ['an empty nickname', (c: PlayerCommands) => c.rename('  ')],
    ['a nickname of 21 characters', (c: PlayerCommands) => c.rename('x'.repeat(21))],
  ])('rejects %s without sending anything', async (_, action) => {
    const { sender, commands } = setup();
    await expect(action(commands)).rejects.toBeInstanceOf(InvalidInputError);
    expect(sender.sent).toEqual([]);
  });

  it('rejects commands about oneself without a player', async () => {
    const { sender, commands } = setup(null);
    await expect(commands.setResting(true)).rejects.toBeInstanceOf(InvalidInputError);
    await expect(commands.leaveSession()).rejects.toBeInstanceOf(InvalidInputError);
    expect(sender.sent).toEqual([]);
    expect(sender.left).toEqual([]);
  });

  it('marks and unmarks a number on every card of the plan', async () => {
    const { sender, commands } = setup();
    await commands.toggle({ kind: 'mark', number: 23, cards: [21, 22] });
    await commands.toggle({ kind: 'unmark', number: 23, cards: [21] });
    expect(sender.sent).toEqual([
      { type: 'mark', card: 21, number: 23 },
      { type: 'mark', card: 22, number: 23 },
      { type: 'unmark', card: 21, number: 23 },
    ]);
  });

  it('sends every mark even when one fails, and reports the failure', async () => {
    const { sender, commands } = setup();
    sender.failOn = (command) => command.type === 'mark' && command.card === 21;
    await expect(commands.toggle({ kind: 'mark', number: 23, cards: [21, 22] })).rejects.toThrow('refused');
    expect(sender.sent).toHaveLength(2);
  });
});
