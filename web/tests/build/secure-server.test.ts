import { describe, expect, it } from 'vitest';
import { requireSecureServer } from '../../build/secure-server';

describe('server address of a build', () => {
  it.each(['https://bingo.example.com', 'http://localhost:8080', 'http://127.0.0.1:8080', 'http://[::1]:8080'])(
    'accepts %s',
    (url) => {
      expect(() => requireSecureServer(url, false)).not.toThrow();
    },
  );

  it.each(['http://bingo.example.com', 'http://192.168.1.20:8080', 'http://localhost.example.com'])(
    'refuses %s unless insecure use is allowed',
    (url) => {
      expect(() => requireSecureServer(url, false)).toThrow(/https:/);
      expect(() => requireSecureServer(url, true)).not.toThrow();
    },
  );
});
