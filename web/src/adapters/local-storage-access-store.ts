import {
  forgetAccess,
  isRole,
  newestFirst,
  rememberAccess,
  type Role,
  type StoredAccess,
} from '../domain/access';
import type { AccessStore } from '../application/ports';

export const ACCESS_STORAGE_KEY = 'good-bingo.access.v1';

export class LocalStorageAccessStore implements AccessStore {
  constructor(private readonly storage: Storage) {}

  all(): StoredAccess[] {
    return newestFirst(this.read());
  }

  save(access: StoredAccess): void {
    this.write(rememberAccess(this.read(), access));
  }

  remove(gameCode: string, role: Role): void {
    this.write(forgetAccess(this.read(), gameCode, role));
  }

  private read(): StoredAccess[] {
    try {
      const parsed: unknown = JSON.parse(this.storage.getItem(ACCESS_STORAGE_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed.filter(isStoredAccess) : [];
    } catch {
      return [];
    }
  }

  private write(accesses: StoredAccess[]): void {
    try {
      this.storage.setItem(ACCESS_STORAGE_KEY, JSON.stringify(accesses));
    } catch {
      return;
    }
  }
}

function isStoredAccess(value: unknown): value is StoredAccess {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const access = value as Record<string, unknown>;
  return (
    typeof access.gameCode === 'string' &&
    isRole(access.role) &&
    typeof access.token === 'string' &&
    (access.player === null || typeof access.player === 'number') &&
    typeof access.savedAt === 'number'
  );
}
