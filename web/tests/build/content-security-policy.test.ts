import type { HtmlTagDescriptor, IndexHtmlTransformHook } from 'vite';
import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy } from '../../build/content-security-policy';

function policyFor(serverUrl: string): string {
  const plugin = contentSecurityPolicy(serverUrl);
  const transform = plugin.transformIndexHtml as IndexHtmlTransformHook;
  const [tag] = transform.call({} as never, '', {} as never) as HtmlTagDescriptor[];
  expect(tag?.attrs?.['http-equiv']).toBe('Content-Security-Policy');
  return String(tag?.attrs?.content);
}

describe('content security policy', () => {
  it('applies only to builds', () => {
    expect(contentSecurityPolicy('https://api.example.test').apply).toBe('build');
  });

  it('allows the local reader to run its worker and WebAssembly', () => {
    const policy = policyFor('https://api.example.test');

    expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(policy).toContain("worker-src 'self'");
  });

  it('connects only to the game server over https and secure sockets', () => {
    const policy = policyFor('https://api.example.test/base');

    expect(policy).toContain("connect-src 'self' https://api.example.test wss://api.example.test");
  });

  it('uses plain sockets for a plain http server', () => {
    expect(policyFor('http://localhost:8080')).toContain('ws://localhost:8080');
  });

  it('loads nothing from other origins', () => {
    const policy = policyFor('https://api.example.test');

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).not.toMatch(/cdn|\*/);
  });
});
