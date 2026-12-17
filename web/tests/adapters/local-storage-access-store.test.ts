import { beforeEach, describe, expect, it } from 'vitest';
import {
  ACCESS_STORAGE_KEY,
  LocalStorageAccessStore,
} from '../../src/adapters/local-storage-access-store';
import { access } from '../support/fakes';

describe('LocalStorageAccessStore', () => {
  beforeEach(() => localStorage.clear());

  it('keeps accesses across instances, newest first', () => {
    new LocalStorageAccessStore(localStorage).save(access({ gameCode: 'OLD111', savedAt: 1 }));
    new LocalStorageAccessStore(localStorage).save(access({ gameCode: 'NEW222', savedAt: 2 }));
    const codes = new LocalStorageAccessStore(localStorage).all().map((stored) => stored.gameCode);
    expect(codes).toEqual(['NEW222', 'OLD111']);
  });

  it('removes one access', () => {
    const store = new LocalStorageAccessStore(localStorage);
    store.save(access());
    store.save(access({ role: 'display', player: null }));
    store.remove('abc123', 'player');
    expect(store.all().map((stored) => stored.role)).toEqual(['display']);
  });

  it('treats unreadable data as no accesses', () => {
    localStorage.setItem(ACCESS_STORAGE_KEY, '{not json');
    expect(new LocalStorageAccessStore(localStorage).all()).toEqual([]);
    localStorage.setItem(ACCESS_STORAGE_KEY, '{"gameCode":"ABC123"}');
    expect(new LocalStorageAccessStore(localStorage).all()).toEqual([]);
  });

  it('skips entries that are not valid accesses', () => {
    const valid = access();
    localStorage.setItem(
      ACCESS_STORAGE_KEY,
      JSON.stringify([valid, null, { ...valid, role: 'admin' }, { ...valid, token: 5 }, { ...valid, player: '1' }]),
    );
    expect(new LocalStorageAccessStore(localStorage).all()).toEqual([valid]);
  });

  it('keeps working when the storage refuses writes', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('quota', 'QuotaExceededError');
      },
    } as unknown as Storage;
    const store = new LocalStorageAccessStore(full);
    expect(() => store.save(access())).not.toThrow();
    expect(store.all()).toEqual([]);
  });
});
