import { test } from '@playwright/test';

import {
  expectKeyboardMotionChangesPlayfield,
  openGame,
  playFieldClip,
  resetPointer,
  runCycle,
  waitBoot,
  waitForCanvasSessionReset,
} from './game-page';

test.describe('сессия claw-machine', () => {
  test.describe.configure({ timeout: 120_000 });

  test('перезапускает игру кнопкой Reset на канвасе', async ({ page }) => {
    await openGame(page);
    await runCycle(page);

    const playfield = await playFieldClip(page);
    const playfieldBeforeReset = await page.screenshot({ clip: playfield });

    const reset = await resetPointer(page);
    await page.mouse.click(reset.x, reset.y);
    await waitForCanvasSessionReset(page, playfieldBeforeReset);
    await runCycle(page);
  });

  test('после перезагрузки страницы снова поднимает играбельную сессию', async ({ page }) => {
    await openGame(page);
    await expectKeyboardMotionChangesPlayfield(page);

    await page.reload();
    await waitBoot(page);
    await expectKeyboardMotionChangesPlayfield(page);
  });
});
