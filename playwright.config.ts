import { defineConfig, devices } from '@playwright/test';

const url = 'http://localhost:4173/tanyao/';
const devUrl = 'http://localhost:5174/tanyao/';

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: url,
    // Tests run without animations; one that needs them turns them on (see the README).
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', testIgnore: '**/*.dev.spec.ts', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'phone',
      testIgnore: '**/*.dev.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true },
    },
    // For development-only pages, which the build leaves out.
    { name: 'dev', testMatch: '**/*.dev.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: devUrl } },
  ],
  webServer: [
    // The built site; `npm run test:e2e` and `check` build it first.
    { command: 'npm run preview -- --strictPort', url, reuseExistingServer: false },
    { command: 'npm run dev -- --port 5174 --strictPort --bypass-lock', url: devUrl, reuseExistingServer: false },
  ],
});
