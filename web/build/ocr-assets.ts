import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';

export const OCR_FOLDER = 'ocr';

const require = createRequire(import.meta.url);

function packageFolder(name: string): string {
  return dirname(require.resolve(`${name}/package.json`));
}

function ocrFiles(): Map<string, string> {
  const tesseract = packageFolder('tesseract.js');
  const core = packageFolder('tesseract.js-core');
  const english = packageFolder('@tesseract.js-data/eng');
  return new Map([
    ['worker.min.js', join(tesseract, 'dist', 'worker.min.js')],
    ['tesseract-core-lstm.wasm.js', join(core, 'tesseract-core-lstm.wasm.js')],
    ['tesseract-core-simd-lstm.wasm.js', join(core, 'tesseract-core-simd-lstm.wasm.js')],
    ['tesseract-core-relaxedsimd-lstm.wasm.js', join(core, 'tesseract-core-relaxedsimd-lstm.wasm.js')],
    ['eng.traineddata.gz', join(english, '4.0.0_best_int', 'eng.traineddata.gz')],
  ]);
}

export function ocrAssets(): Plugin {
  const files = ocrFiles();
  return {
    name: 'good-bingo:ocr-assets',
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const path = new URL(request.url ?? '/', 'http://localhost').pathname;
        const source = files.get(path.replace(new RegExp(`^/${OCR_FOLDER}/`), ''));
        if (!path.startsWith(`/${OCR_FOLDER}/`) || source === undefined) {
          next();
          return;
        }
        response.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'application/octet-stream');
        response.end(readFileSync(source));
      });
    },
    generateBundle() {
      for (const [name, source] of files) {
        this.emitFile({ type: 'asset', fileName: `${OCR_FOLDER}/${name}`, source: readFileSync(source) });
      }
    },
  };
}
