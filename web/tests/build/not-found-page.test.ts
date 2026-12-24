import { describe, expect, it, vi } from 'vitest';
import { notFoundPage } from '../../build/not-found-page';

describe('not found page', () => {
  it('is a copy of the site, so any address opens it', () => {
    const emitFile = vi.fn();
    const generate = notFoundPage().generateBundle as unknown as (
      this: { emitFile: typeof emitFile },
      options: unknown,
      bundle: Record<string, { type: string; source: string }>,
    ) => void;

    generate.call({ emitFile }, {}, { 'index.html': { type: 'asset', source: '<!doctype html>' } });

    expect(emitFile).toHaveBeenCalledExactlyOnceWith({ type: 'asset', fileName: '404.html', source: '<!doctype html>' });
  });
});
