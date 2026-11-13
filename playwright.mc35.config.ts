import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/landing',
  outputDir: './test-results-mc35',
  testMatch: 'mc35-*.spec.ts',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:4319',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node dist/marea-landing-preview/server/server.mjs',
    url: 'http://127.0.0.1:4319/__preview/health',
    env: { MAREA_LANDING_PREVIEW_PORT: '4319' },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
