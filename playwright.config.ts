import { defineConfig, devices } from '@playwright/test';

// Each server takes any free port, so that several checkouts can run their tests at once.
// Playwright reads the port from what the server prints and puts it in the environment,
// where the workers find it when they load this file.
const url = `http://localhost:${process.env.PREVIEW_PORT}/`;
const devUrl = `http://localhost:${process.env.DEV_PORT}/`;

const server = {
  // Colour codes would split the address that `wait` looks for.
  env: { NO_COLOR: '1' },
  // --bypass-lock: a server already running from this checkout is no obstacle.
  args: '--port 0 --bypass-lock',
};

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
    { name: 'chromium', testIgnore: ['**/*.dev.spec.ts', '**/*.phone.spec.ts'], use: { ...devices['Desktop Chrome'] } },
    {
      name: 'phone',
      testMatch: '**/*.phone.spec.ts',
      use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 740 }, hasTouch: true },
    },
    // For development-only pages, which the build leaves out.
    { name: 'dev', testMatch: '**/*.dev.spec.ts', use: { ...devices['Desktop Chrome'], baseURL: devUrl } },
  ],
  webServer: [
    // The built site; `npm run test:e2e` and `check` build it first.
    {
      command: `npm run preview -- ${server.args}`,
      env: server.env,
      wait: { stdout: /http:\/\/localhost:(?<preview_port>\d+)/ },
    },
    {
      command: `npm run dev -- ${server.args}`,
      env: server.env,
      wait: { stdout: /http:\/\/localhost:(?<dev_port>\d+)/ },
    },
  ],
});
