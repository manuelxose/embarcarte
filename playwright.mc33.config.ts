import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e/landing',
  outputDir: './test-results-mc33',
  testMatch: 'mc33-*.spec.ts',
  workers: 1,
  timeout: 60_000,
  use: {
    baseURL: 'http://127.0.0.1:4313',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node dist/marea-landing-preview/server/server.mjs',
    url: 'http://127.0.0.1:4313/__preview/health',
    env: { MAREA_LANDING_PREVIEW_PORT: '4313' },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
