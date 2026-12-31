import { describe, expect, it } from 'vitest';
import { InvalidInputError } from '../../src/application/failure';
import { HostCommands, type CommandSender } from '../../src/application/host-commands';
import type { Command } from '../../src/lib/protocol/Command';
import { PAPER_ROWS, layoutOf } from '../support/host-view';

class RecordingSender implements CommandSender {
  readonly sent: Command[] = [];

  async send(command: Command): Promise<void> {
    this.sent.push(command);
  }
}

const SETTINGS = { priceCents: 100, linePercentage: 20, bingoPercentage: 70, currency: 'eur', rounding: false } as const;

function setup() {
  const sender = new RecordingSender();
  return { sender, commands: new HostCommands(sender) };
}

describe('host commands', () => {
  it('builds the protocol command for each intention', async () => {
    const { sender, commands } = setup();
    await commands.changeSettings({ priceCents: 150, linePercentage: 20, bingoPercentage: 70, currency: 'eur', rounding: true });
    await commands.setExtraPot(150);
    await commands.setExtraPot(0);
    await commands.addSeries(2);
    await commands.startDrawing();
    await commands.drawBall();
    await commands.pause();
    await commands.resume();
    await commands.setAutoDraw(8);
    await commands.setAutoDraw(null);
    await commands.setPlayerStage(false);
    await commands.claim(61, 'bingo');
    await commands.resolve('line', [4, 5]);
    await commands.correctWinners([], [11]);
    await commands.abortGame();
    await commands.openNextGame();
    await commands.closeSession();
    await commands.closeSessionWithGala();
    await commands.setResting(2, true);
    await commands.removePlayer(2);
    await commands.releaseRestingCards(2);
    await commands.generateLinkCode(2);
    await commands.setPaid(2, true);
    await commands.addRandomCards(2, 3, 5);
    await commands.releaseCard(61);
    await commands.regenerateHostCode();
    expect(sender.sent).toEqual([
      {
        type: 'changeConfiguration',
        priceCents: 150,
        linePercentage: 20,
        bingoPercentage: 70,
        currency: 'eur',
        rounding: true,
      },
      { type: 'setExtraPot', amountCents: 150 },
      { type: 'setExtraPot', amountCents: 0 },
      { type: 'addSeries', count: 2 },
      { type: 'startDrawing' },
      { type: 'drawBall' },
      { type: 'pause' },
      { type: 'resume' },
      { type: 'setAutoDraw', intervalSeconds: 8 },
      { type: 'setAutoDraw', intervalSeconds: null },
      { type: 'setPlayerStage', visible: false },
      { type: 'claim', card: 61, figure: 'bingo' },
      { type: 'resolve', figure: 'line', claims: [4, 5] },
      { type: 'correctWinners', line: [], bingo: [11] },
      { type: 'abortGame' },
      { type: 'openNextGame' },
      { type: 'closeSession' },
      { type: 'closeSessionWithGala' },
      { type: 'setResting', player: 2, resting: true },
      { type: 'removePlayer', player: 2 },
      { type: 'releaseRestingCards', player: 2 },
      { type: 'generateLinkCode', player: 2 },
      { type: 'setPaid', player: 2, paid: true },
      { type: 'quickPick', player: 2, count: 3 },
      { type: 'releaseCard', card: 61 },
      { type: 'regenerateHostCode' },
    ]);
  });

  it('trims nicknames before sending them', async () => {
    const { sender, commands } = setup();
    await commands.addPlayer('  Carmen ');
    await commands.renamePlayer(2, ' Carmen G. ');
    expect(sender.sent).toEqual([
      { type: 'addPlayer', nickname: 'Carmen' },
      { type: 'renamePlayer', player: 2, nickname: 'Carmen G.' },
    ]);
  });

  it('sends a paper card as its laid-out card', async () => {
    const { sender, commands } = setup();
    await commands.registerPaperCard(2, PAPER_ROWS);
    expect(sender.sent).toEqual([{ type: 'registerPhysicalCard', player: 2, layout: layoutOf(PAPER_ROWS) }]);
  });

  it.each([
    ['prizes over 100 %', (c: HostCommands) => c.changeSettings({ ...SETTINGS, linePercentage: 40, bingoPercentage: 70 })],
    ['a price of zero', (c: HostCommands) => c.changeSettings({ ...SETTINGS, priceCents: 0 })],
    ['a negative extra pot', (c: HostCommands) => c.setExtraPot(-5)],
    ['a fraction of a cent of extra pot', (c: HostCommands) => c.setExtraPot(1.5)],
    ['no random cards', (c: HostCommands) => c.addRandomCards(2, 0, 5)],
    ['more random cards than free', (c: HostCommands) => c.addRandomCards(2, 6, 5)],
    ['zero series', (c: HostCommands) => c.addSeries(0)],
    ['an interval of 2 seconds', (c: HostCommands) => c.setAutoDraw(2)],
    ['an interval of 61 seconds', (c: HostCommands) => c.setAutoDraw(61)],
    ['resolving with no claim chosen', (c: HostCommands) => c.resolve('bingo', [])],
    ['a correction without bingo winners', (c: HostCommands) => c.correctWinners([11], [])],
    ['an empty nickname', (c: HostCommands) => c.addPlayer('   ')],
    ['a nickname of 21 characters', (c: HostCommands) => c.renamePlayer(2, 'x'.repeat(21))],
    ['a paper card with problems', (c: HostCommands) => c.registerPaperCard(2, [[3, 25, 41, 60, 88], [7, 12, 33, 54, 72], [19, 28, 47, 66, null]])],
  ])('refuses %s without sending anything', async (_, act) => {
    const { sender, commands } = setup();
    await expect(act(commands)).rejects.toBeInstanceOf(InvalidInputError);
    expect(sender.sent).toEqual([]);
  });
});
