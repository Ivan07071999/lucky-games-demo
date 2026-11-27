import { expect, test } from '@playwright/test';

import { BOOT_TIMEOUT_MS, CLAW_ROUTE, gameCanvas } from './game-page';

test.describe('Claw machine startup', () => {
  test('shows the game canvas and hides the loading screen', async ({ page }) => {
    await page.goto(CLAW_ROUTE);

    await expect(gameCanvas(page)).toBeVisible({ timeout: BOOT_TIMEOUT_MS });
    await expect(page.getByRole('status')).toBeHidden();
    await expect(page.getByRole('alert')).toBeHidden();
  });
});
