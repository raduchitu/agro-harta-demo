import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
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
});
