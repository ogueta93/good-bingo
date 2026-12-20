import type { SessionView } from '../lib/protocol/SessionView';

export const MAX_NICKNAME_LENGTH = 14;

export function cleanNickname(nickname: string): string {
  return nickname.trim();
}

export function isValidNickname(nickname: string): boolean {
  const length = [...cleanNickname(nickname)].length;
  return length >= 1 && length <= MAX_NICKNAME_LENGTH;
}

export function nicknameOf(view: SessionView, player: number): string {
  return (
    view.public.players.find((summary) => summary.id === player)?.nickname ??
    view.public.stats.playerRanking.find((entry) => entry.player === player)?.nickname ??
    `#${player}`
  );
}

function folded(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase();
}

export function nicknameMatches(nickname: string, query: string): boolean {
  return folded(nickname).includes(folded(query.trim()));
}
