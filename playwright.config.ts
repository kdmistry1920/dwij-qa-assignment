import { defineConfig } from '@playwright/test';
import 'dotenv/config';

// Everything environment-specific lives here, never inside a test.
// Override with environment variables or a local .env file (see .env.example).
const BASE_URL = process.env.BASE_URL ?? 'https://www.saucedemo.com';
const BROWSER = (process.env.BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit';
const HEADLESS = process.env.HEADLESS !== 'false';

export default defineConfig({
  fullyParallel: true, // tests share nothing, so they may run in any order
  retries: 0, // a flaky test should fail loudly, not be hidden by a retry
  timeout: 60_000, // max time for one whole test
  expect: { timeout: 10_000 }, // default max wait for each expect(...) condition
  reporter: [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: BASE_URL,
    browserName: BROWSER,
    headless: HEADLESS,
    testIdAttribute: 'data-test', // SauceDemo marks elements with data-test="..."
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    // Part 1: browser tests against SauceDemo
    { name: 'ui', testDir: './tests/ui' },
    // Part 2: plain unit tests; they never request a page, so no browser starts
    { name: 'unit', testDir: './tests/unit' },
  ],
});
