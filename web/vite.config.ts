import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { contentSecurityPolicy } from './build/content-security-policy.ts';

const kitFolder = fileURLToPath(new URL('../lottery-keno-kit-32-pro', import.meta.url));
const noKitFolder = fileURLToPath(new URL('./build/no-kit', import.meta.url));
const webFolder = fileURLToPath(new URL('.', import.meta.url));
const defaultServerUrl = 'http://localhost:8080';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, webFolder, 'VITE_');
  const kit = env.VITE_ASSET_KIT === 'off' ? noKitFolder : kitFolder;
  return {
    base: './',
    plugins: [
      svelte(),
      svelteTesting(),
      paraglideVitePlugin({
        project: './project.inlang',
        outdir: './src/paraglide',
        strategy: ['localStorage', 'preferredLanguage', 'baseLocale'],
      }),
      contentSecurityPolicy(env.VITE_SERVER_URL || defaultServerUrl),
    ],
    build: {
      assetsInlineLimit: 0,
    },
    test: {
      environment: 'jsdom',
      include: ['tests/**/*.test.ts'],
      setupFiles: ['./tests/setup.ts'],
    },
    preview: {
      port: 7069,
      strictPort: true,
    },
    resolve: {
      alias: {
        $kit: kit,
      },
    },
    server: {
      port: 7069,
      strictPort: true,
      fs: {
        allow: [webFolder, kit],
      },
    },
  };
});
