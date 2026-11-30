import { expect, test } from '@playwright/test';

import {
  attachUnexpectedErrorGuards,
  canvasStatusRetryPoint,
  clickAt,
  expectCanvasStatusOverlay,
  gameCanvas,
  openGame,
  runSpinToIdle,
  statusMessageClip,
  VIEWPORT,
} from './game-page';

test.describe('Egypt slot startup', () => {
  test('shows the canvas and hides the loading screen', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await openGame(page);

    await expect(gameCanvas(page)).toBeVisible();
    await expect(page.getByRole('status')).toBeHidden();
    assertClean();
  });

  test('plays a spin in a browser without Service Workers', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await page.addInitScript(() => {
      Reflect.deleteProperty(Navigator.prototype, 'serviceWorker');
    });

    await openGame(page);
    await runSpinToIdle(page);
    assertClean();
  });

  test('shows a canvas load error with retry when slot API is unavailable', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.clear();
      let slotApiAttempts = 0;
      Reflect.set(window, '__egyptSlotApiAttempts', () => slotApiAttempts);
      const originalFetch = window.fetch.bind(window);
      window.fetch = async (input, init) => {
        const url =
          typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/api/slot')) {
          slotApiAttempts += 1;
          throw new TypeError('Failed to fetch');
        }
        return originalFetch(input, init);
      };
    });
    await page.setViewportSize(VIEWPORT);
    await page.goto('/games/egypt-slot');
    const loadingBaseline = await page.screenshot({ clip: await statusMessageClip(page) });

    await expect(page.getByRole('status')).toBeHidden({ timeout: 30_000 });
    await expectCanvasStatusOverlay(page, loadingBaseline);
    const attemptsBeforeRetry = await page.evaluate<number>(
      () => (Reflect.get(window, '__egyptSlotApiAttempts') as (() => number) | undefined)?.() ?? 0,
    );
    await clickAt(page, canvasStatusRetryPoint(page));
    await expect
      .poll(() =>
        page.evaluate<number>(
          () =>
            (Reflect.get(window, '__egyptSlotApiAttempts') as (() => number) | undefined)?.() ?? 0,
        ),
      )
      .toBeGreaterThan(attemptsBeforeRetry);
  });
});
