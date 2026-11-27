import { test } from '@playwright/test';

import {
  expectKeyboardMotionChangesPlayfield,
  openGame,
  resetPointer,
  runCycle,
  snapshotStablePlayfield,
  waitBoot,
  waitForCanvasSessionReset,
} from './game-page';

test.describe('Claw machine session', () => {
  test.describe.configure({ timeout: 120_000 });

  test('resets the game with the on-canvas Reset button', async ({ page }) => {
    await openGame(page);
    await runCycle(page);
    await expectKeyboardMotionChangesPlayfield(page);

    const playfieldBeforeReset = await snapshotStablePlayfield(page);
    const reset = await resetPointer(page);
    await page.mouse.click(reset.x, reset.y);
    await waitForCanvasSessionReset(page, playfieldBeforeReset);
    await runCycle(page);
  });

  test('starts a playable session after page reload', async ({ page }) => {
    await openGame(page);
    await expectKeyboardMotionChangesPlayfield(page);

    await page.reload();
    await waitBoot(page);
    await expectKeyboardMotionChangesPlayfield(page);
  });
});
