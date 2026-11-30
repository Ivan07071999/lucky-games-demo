import { expect, test } from '@playwright/test';

import {
  attachUnexpectedErrorGuards,
  clickSpin,
  expectCanvasStatusOverlay,
  installSpinWebSocketFailure,
  openGame,
  statusMessageClip,
} from './game-page';

test.describe('Egypt slot round failure', () => {
  test('shows a canvas spin error after WebSocket ERROR from the server', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    const failure = await installSpinWebSocketFailure(page);
    await openGame(page);
    const idleCenter = await page.screenshot({ clip: await statusMessageClip(page) });
    await clickSpin(page);

    await expect
      .poll(() => failure.spinErrorResponses(), { timeout: 30_000 })
      .toBeGreaterThanOrEqual(1);
    await expectCanvasStatusOverlay(page, idleCenter);
    assertClean();
  });
});
