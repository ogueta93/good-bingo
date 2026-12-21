import { beforeEach, describe, expect, it } from 'vitest';
import { storedChoice, storedText } from '../../src/ui/stored-choice.svelte';

beforeEach(() => {
  localStorage.clear();
});

describe('storedChoice', () => {
  it('reads a known stored value and falls back on anything else', () => {
    localStorage.setItem('choice', 'list');
    expect(storedChoice('choice', ['carousel', 'list'], 'carousel').current).toBe('list');

    localStorage.setItem('choice', 'grid');
    expect(storedChoice('choice', ['carousel', 'list'], 'carousel').current).toBe('carousel');
  });

  it('keeps the new value for the next read', () => {
    storedChoice('choice', ['carousel', 'list'], 'carousel').current = 'list';
    expect(storedChoice('choice', ['carousel', 'list'], 'carousel').current).toBe('list');
  });
});

describe('storedText', () => {
  it('starts empty and keeps any text for the next read', () => {
    expect(storedText('text').current).toBe('');

    storedText('text').current = 'ABC123:1:line:4';
    expect(storedText('text').current).toBe('ABC123:1:line:4');
  });
});
