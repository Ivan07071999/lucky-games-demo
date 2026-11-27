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

test.describe('цикл клешни', () => {
  test.describe.configure({ timeout: 120_000 });

  test('двигает клешню джойстиком мышью', async ({ page }) => {
    await openGame(page);
    await page.waitForTimeout(1_000);
    await expectJoystickMotionChangesPlayfield(page);
  });

  test('двигает клешню стрелками клавиатуры', async ({ page }) => {
    await openGame(page);
    await page.waitForTimeout(500);
    await expectKeyboardMotionChangesPlayfield(page);
  });

  test('проводит клешню по циклу и возвращает игру в покой', async ({ page }) => {
    await openGame(page);
    await runCycle(page);
    await expectKeyboardMotionChangesPlayfield(page);
  });

  test('запускает цикл клавишей Enter', async ({ page }) => {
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
