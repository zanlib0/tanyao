import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173/tanyao/';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Tests run against the built site; `npm run test:e2e` and `check` build it first.
  webServer: {
    command: 'npm run preview -- --strictPort',
    url,
    reuseExistingServer: false,
  },
});
