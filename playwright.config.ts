import { defineConfig, devices } from '@playwright/test';
import { defineBddProject } from 'playwright-bdd';

const PORT = 4173;

export default defineConfig({
  forbidOnly: Boolean(process.env['CI']),
  reporter: [['list']],
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 900 },
    baseURL: `http://localhost:${String(PORT)}`,
  },
  // Runs against the production build, which is what a demo uses.
  webServer: {
    // Mode e2e builds without the Google key, so every test runs on the demo map (E05-REQ-13).
    command: `npm run build -- --mode e2e && npm run preview -- --port ${String(PORT)} --strictPort`,
    port: PORT,
  },
  projects: [
    { name: 'smoke', testDir: 'tests/e2e', testMatch: '*.spec.ts' },
    defineBddProject({
      name: 'scenarios',
      features: 'tests/e2e/features/*.feature',
      steps: 'tests/e2e/steps/*.ts',
      // A missing step fails the run, unless the scenario is tagged @pending (steps/pending.ts).
      missingSteps: 'fail-on-run',
    }),
  ],
});
