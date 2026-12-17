import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** The committed Maps Demo Key. An empty or missing file means the demo map. */
const GOOGLE_KEY_FILE = fileURLToPath(new URL('./google_apy_key_demo', import.meta.url));
/** The browser tests always run on the demo map (E05-REQ-13). */
const E2E_MODE = 'e2e';

function googleMapsKey(mode: string): string {
  if (mode === E2E_MODE || !existsSync(GOOGLE_KEY_FILE)) return '';
  return readFileSync(GOOGLE_KEY_FILE, 'utf8').trim();
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Unit tests set the key themselves.
  define:
    mode === 'test'
      ? {}
      : { 'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(googleMapsKey(mode)) },
  // MapLibre alone is about 1 MB; splitting a locally hosted demo gains nothing.
  build: { chunkSizeWarningLimit: 2500 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      include: ['src/{domain,auth,data,gis,store}/**/*.ts'],
      // React hooks run in the browser tests.
      exclude: ['src/store/hooks.ts', 'src/store/index.ts'],
      thresholds: { statements: 90, branches: 80, functions: 80, lines: 90 },
    },
  },
}));
