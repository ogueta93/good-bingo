import type { JoinRole } from '../lib/protocol/JoinRole';
import { normalizeCode } from './codes';

export type Role = JoinRole;

export const ROLES: readonly Role[] = ['display', 'host', 'player'];

export interface StoredAccess {
  readonly gameCode: string;
  readonly role: Role;
  readonly token: string;
  readonly player: number | null;
  readonly savedAt: number;
}

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function sameAccess(access: StoredAccess, gameCode: string, role: Role): boolean {
  return access.gameCode === normalizeCode(gameCode) && access.role === role;
}

export function rememberAccess(
  accesses: readonly StoredAccess[],
  access: StoredAccess,
): StoredAccess[] {
  const normalized = { ...access, gameCode: normalizeCode(access.gameCode) };
  return [
    normalized,
    ...accesses.filter((stored) => !sameAccess(stored, normalized.gameCode, normalized.role)),
  ];
}

export function forgetAccess(
  accesses: readonly StoredAccess[],
  gameCode: string,
  role: Role,
): StoredAccess[] {
  return accesses.filter((stored) => !sameAccess(stored, gameCode, role));
}

export function findAccess(
  accesses: readonly StoredAccess[],
  gameCode: string,
  role: Role,
): StoredAccess | undefined {
  return accesses.find((stored) => sameAccess(stored, gameCode, role));
}

export function newestFirst(accesses: readonly StoredAccess[]): StoredAccess[] {
  return [...accesses].sort((a, b) => b.savedAt - a.savedAt);
}
