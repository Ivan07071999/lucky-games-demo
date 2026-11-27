import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const baseURL = 'http://localhost:5400';

export default defineConfig({
  testDir: './src/games/claw-machine/e2e',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Один WebGL-контекст на процесс: параллель гоняет несколько Pixi Application и бутстрап срывается.
  workers: 1,
  reporter: isCI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: isCI ? { args: ['--enable-unsafe-swiftshader'] } : {},
  },
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'pnpm run dev:client',
    url: baseURL,
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
