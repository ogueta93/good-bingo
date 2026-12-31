import type { Command } from '../lib/protocol/Command';
import type { Figure } from '../lib/protocol/Figure';
import {
  areValidSettings,
  isValidAutoDrawInterval,
  isValidSeriesCount,
  type PrizeSettings,
} from '../domain/host-inputs';
import { cleanNickname, isValidNickname } from '../domain/nickname';
import { draftPaperCard, isRegistrable, type TypedRows } from '../domain/paper-card';
import { InvalidInputError } from './failure';

export interface CommandSender {
  send(command: Command): Promise<void>;
}

export class HostCommands {
  constructor(private readonly sender: CommandSender) {}

  changeSettings(settings: PrizeSettings): Promise<void> {
    return this.checked(areValidSettings(settings), { type: 'changeConfiguration', ...settings });
  }

  setExtraPot(amountCents: number): Promise<void> {
    return this.checked(Number.isInteger(amountCents) && amountCents >= 0, { type: 'setExtraPot', amountCents });
  }

  addSeries(count: number): Promise<void> {
    return this.checked(isValidSeriesCount(count), { type: 'addSeries', count });
  }

  startDrawing(): Promise<void> {
    return this.sender.send({ type: 'startDrawing' });
  }

  drawBall(): Promise<void> {
    return this.sender.send({ type: 'drawBall' });
  }

  pause(): Promise<void> {
    return this.sender.send({ type: 'pause' });
  }

  resume(): Promise<void> {
    return this.sender.send({ type: 'resume' });
  }

  setAutoDraw(intervalSeconds: number | null): Promise<void> {
    const valid = intervalSeconds === null || isValidAutoDrawInterval(intervalSeconds);
    return this.checked(valid, { type: 'setAutoDraw', intervalSeconds });
  }

  setPlayerStage(visible: boolean): Promise<void> {
    return this.sender.send({ type: 'setPlayerStage', visible });
  }

  claim(card: number, figure: Figure): Promise<void> {
    return this.sender.send({ type: 'claim', card, figure });
  }

  rejectClaim(claim: number): Promise<void> {
    return this.sender.send({ type: 'rejectClaim', claim });
  }

  resolve(figure: Figure, claims: readonly number[]): Promise<void> {
    return this.checked(claims.length > 0, { type: 'resolve', figure, claims: [...claims] });
  }

  correctWinners(line: readonly number[], bingo: readonly number[]): Promise<void> {
    return this.checked(bingo.length > 0, { type: 'correctWinners', line: [...line], bingo: [...bingo] });
  }

  abortGame(): Promise<void> {
    return this.sender.send({ type: 'abortGame' });
  }

  openNextGame(): Promise<void> {
    return this.sender.send({ type: 'openNextGame' });
  }

  closeSession(): Promise<void> {
    return this.sender.send({ type: 'closeSession' });
  }

  closeSessionWithGala(): Promise<void> {
    return this.sender.send({ type: 'closeSessionWithGala' });
  }

  addPlayer(nickname: string): Promise<void> {
    return this.checked(isValidNickname(nickname), { type: 'addPlayer', nickname: cleanNickname(nickname) });
  }

  renamePlayer(player: number, nickname: string): Promise<void> {
    return this.checked(isValidNickname(nickname), {
      type: 'renamePlayer',
      player,
      nickname: cleanNickname(nickname),
    });
  }

  setResting(player: number, resting: boolean): Promise<void> {
    return this.sender.send({ type: 'setResting', player, resting });
  }

  removePlayer(player: number): Promise<void> {
    return this.sender.send({ type: 'removePlayer', player });
  }

  addRandomCards(player: number, count: number, max: number): Promise<void> {
    return this.checked(Number.isInteger(count) && count >= 1 && count <= max, { type: 'quickPick', player, count });
  }

  setPaid(player: number, paid: boolean): Promise<void> {
    return this.sender.send({ type: 'setPaid', player, paid });
  }

  releaseRestingCards(player: number): Promise<void> {
    return this.sender.send({ type: 'releaseRestingCards', player });
  }

  generateLinkCode(player: number): Promise<void> {
    return this.sender.send({ type: 'generateLinkCode', player });
  }

  registerPaperCard(player: number, rows: TypedRows): Promise<void> {
    const draft = draftPaperCard(rows);
    return this.checked(isRegistrable(draft), { type: 'registerPhysicalCard', player, layout: draft.layout });
  }

  releaseCard(card: number): Promise<void> {
    return this.sender.send({ type: 'releaseCard', card });
  }

  regenerateHostCode(): Promise<void> {
    return this.sender.send({ type: 'regenerateHostCode' });
  }

  private checked(valid: boolean, command: Command): Promise<void> {
    return valid ? this.sender.send(command) : Promise.reject(new InvalidInputError());
  }
}
