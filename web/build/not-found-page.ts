import type { Plugin } from 'vite';

/** GitHub Pages answers unknown addresses with `404.html`; being the site itself, it opens any screen. */
export function notFoundPage(): Plugin {
  return {
    name: 'good-bingo:not-found-page',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html'];
      if (index?.type === 'asset') {
        this.emitFile({ type: 'asset', fileName: '404.html', source: index.source });
      }
    },
  };
}
