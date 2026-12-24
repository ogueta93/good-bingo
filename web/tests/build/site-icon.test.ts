import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('site icon', () => {
  it('links only to files that the site serves', () => {
    const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');
    const icons = [...page.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')];
    const files = icons.map((icon) => icon.getAttribute('href')!);

    expect(files).toEqual(['/favicon.ico', '/favicon.svg', '/apple-touch-icon.png']);
    for (const file of files) {
      expect(existsSync(`public${file}`), file).toBe(true);
    }
  });
});
