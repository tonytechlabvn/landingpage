import { defineConfig, devices } from '@playwright/test';

// Target the live production site by default. Override with PLAYWRIGHT_BASE_URL
// to point at staging or local. Tests are read-mostly except for the
// registration spec which intentionally inserts leads via the public form.
export default defineConfig({
  testDir: './specs',
  timeout: 90_000,
  expect: { timeout: 10_000 },
  fullyParallel: false, // sequential to keep DB inserts ordered
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://vibecoding.tonytechlab.com',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
