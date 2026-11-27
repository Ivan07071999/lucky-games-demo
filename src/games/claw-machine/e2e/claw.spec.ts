import { expect, test } from '@playwright/test';

import {
  blurKeyboardFocus,
  CYCLE_TIMEOUT_MS,
  dropButtonClip,
  expectJoystickMotionChangesPlayfield,
  expectKeyboardMotionChangesPlayfield,
  openGame,
  runCycle,
} from './game-page';

test.describe('Claw controls and cycle', () => {
  test.describe.configure({ timeout: 120_000 });

  test('moves the claw with the mouse joystick', async ({ page }) => {
    await openGame(page);
    await expectJoystickMotionChangesPlayfield(page);
  });

  test('moves the claw with the arrow keys', async ({ page }) => {
    await openGame(page);
    await expectKeyboardMotionChangesPlayfield(page);
  });

  test('completes a claw cycle and returns to idle', async ({ page }) => {
    await openGame(page);
    await runCycle(page);
    await expectKeyboardMotionChangesPlayfield(page);
  });

  test('starts a claw cycle with Enter', async ({ page }) => {
    await openGame(page);
    const clip = await dropButtonClip(page);
    const idleDrop = await page.screenshot({ clip });

    await blurKeyboardFocus(page);
    await page.keyboard.press('Enter');

    await expect.poll(async () => !idleDrop.equals(await page.screenshot({ clip }))).toBe(true);

    await expect
      .poll(async () => idleDrop.equals(await page.screenshot({ clip })), {
        timeout: CYCLE_TIMEOUT_MS,
      })
      .toBe(true);
  });
});
