import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const configDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(configDir, '../../../..');
const isCI = !!process.env.CI;
const baseURL = 'http://localhost:5400';

export default defineConfig({
  testDir: configDir,
  testMatch: '**/*.spec.ts',
  timeout: 90_000,
  fullyParallel: false,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: 1,
  reporter: isCI ? [['github'], ['list']] : 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    launchOptions: isCI ? { args: ['--enable-unsafe-swiftshader'] } : {},
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'pnpm server:start',
      port: 3001,
      cwd: repoRoot,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
    {
      command: 'pnpm dev:client',
      url: baseURL,
      cwd: repoRoot,
      reuseExistingServer: !isCI,
      timeout: 120_000,
    },
  ],
});
