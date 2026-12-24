import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { playwright } from '@vitest/browser-playwright';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { contentSecurityPolicy } from './build/content-security-policy.ts';
import { notFoundPage } from './build/not-found-page.ts';
import { ocrAssets } from './build/ocr-assets.ts';
import { requireSecureServer } from './build/secure-server.ts';

const webFolder = fileURLToPath(new URL('.', import.meta.url));
const defaultServerUrl = 'http://localhost:8080';

export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, webFolder, 'VITE_');
  const serverUrl = env.VITE_SERVER_URL || defaultServerUrl;
  if (command === 'build' && !isPreview) {
    requireSecureServer(serverUrl, env.VITE_ALLOW_INSECURE_HTTP === 'true');
  }
  return {
    base: env.VITE_BASE_PATH || '/',
    plugins: [
      svelte(),
      svelteTesting(),
      paraglideVitePlugin({
        project: './project.inlang',
        outdir: './src/paraglide',
        strategy: ['localStorage', 'preferredLanguage', 'baseLocale'],
      }),
      contentSecurityPolicy(serverUrl),
      ocrAssets(),
      notFoundPage(),
    ],
    build: {
      assetsInlineLimit: 0,
    },
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'unit',
            environment: 'jsdom',
            include: ['tests/**/*.test.ts'],
            exclude: ['tests/browser/**'],
            setupFiles: ['@testing-library/svelte/vitest', './tests/setup.ts'],
          },
        },
        {
          extends: true,
          resolve: { conditions: ['browser'] },
          test: {
            name: 'browser',
            include: ['tests/browser/**/*.test.ts'],
            testTimeout: 60_000,
            browser: {
              enabled: true,
              headless: true,
              provider: playwright({ launchOptions: { channel: 'chrome' } }),
              instances: [{ browser: 'chromium' }],
            },
          },
        },
      ],
    },
    preview: {
      port: 7069,
      strictPort: true,
    },
    server: {
      port: 7069,
      strictPort: true,
    },
  };
});
