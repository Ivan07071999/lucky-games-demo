import { test } from '@playwright/test';

import {
  attachUnexpectedErrorGuards,
  enableWinCombinationDemo,
  openGame,
  openSettings,
  quickStopActiveSpin,
  runSpinToIdle,
  selectCascadeMode,
} from './game-page';

test.describe('Egypt slot round', () => {
  test('runs a spin from press to idle', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await openGame(page);
    await runSpinToIdle(page);
    assertClean();
  });

  test('quick-stops the reels and returns to idle', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await openGame(page);
    await quickStopActiveSpin(page);
    assertClean();
  });

  test('runs a deterministic win-combination demo round to idle', async ({ page }) => {
    test.setTimeout(120_000);
    const assertClean = attachUnexpectedErrorGuards(page);
    await openGame(page);
    await openSettings(page);
    await enableWinCombinationDemo(page);
    await page.keyboard.press('Escape');
    await runSpinToIdle(page, 90_000);
    assertClean();
  });

  test('runs a cascade-mode round to idle', async ({ page }) => {
    test.setTimeout(120_000);
    const assertClean = attachUnexpectedErrorGuards(page);
    await openGame(page);
    await openSettings(page);
    await selectCascadeMode(page);
    await page.keyboard.press('Escape');
    await runSpinToIdle(page, 90_000);
    assertClean();
  });
});
