import { describe, expect, it } from 'vitest';
import { serverEndpoints } from '../../src/adapters/config';

describe('server endpoints', () => {
  it('use the local server when no address is configured', () => {
    expect(serverEndpoints(undefined)).toEqual({
      http: 'http://localhost:8080',
      socket: 'ws://localhost:8080/api/ws',
    });
    expect(serverEndpoints('  ').http).toBe('http://localhost:8080');
  });

  it('use a secure socket for a secure server and drop trailing slashes', () => {
    expect(serverEndpoints(' https://bingo.example.com/ ')).toEqual({
      http: 'https://bingo.example.com',
      socket: 'wss://bingo.example.com/api/ws',
    });
  });

  it('keep a path prefix', () => {
    expect(serverEndpoints('https://example.com/bingo/').socket).toBe('wss://example.com/bingo/api/ws');
  });
});
