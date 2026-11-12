import base from './playwright.mc33.config';
import { defineConfig } from '@playwright/test';

export default defineConfig({ ...base, testMatch: 'mc34-*.spec.ts' });
