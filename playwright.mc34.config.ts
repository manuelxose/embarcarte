import base from './playwright.mc33.config';
import { defineConfig } from '@playwright/test';

export default defineConfig({
  ...base,
  outputDir: './test-results-mc34',
  testMatch: 'mc34-*.spec.ts',
  webServer: {
    command: 'node dist/marea-landing-preview/server/server.mjs',
    url: 'http://127.0.0.1:4313/__preview/health',
    env: {
      MAREA_LANDING_PREVIEW_PORT: '4313',
      MAREA_MC35_DEMO_CREDENTIALS: JSON.stringify({ admin: 'test-only-admin-credential' }),
    },
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
