import { expect, test, type Page } from '@playwright/test';

const LANGUAGE_KEY = 'lucky-games-language';
const THEME_KEY = 'lucky-games-theme';

function isBenignConsoleError(text: string): boolean {
  return text.startsWith('[vite] failed to connect to websocket');
}

function attachUnexpectedErrorGuards(page: Page): () => void {
  const errors: string[] = [];

  const onPageError = (error: Error) => {
    errors.push(error.message);
  };
  const onConsole = (message: { type(): string; text(): string }) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (isBenignConsoleError(text)) return;
    errors.push(text);
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsole);

  return () => {
    page.off('pageerror', onPageError);
    page.off('console', onConsole);
    expect(errors, errors.join('\n')).toEqual([]);
  };
}

async function seedEnglishDark(page: Page) {
  await page.addInitScript(
    ({ languageKey, themeKey, seedFlag }) => {
      if (window.sessionStorage.getItem(seedFlag) === '1') return;
      window.localStorage.setItem(languageKey, 'en');
      window.localStorage.setItem(themeKey, 'dark');
      window.sessionStorage.setItem(seedFlag, '1');
    },
    { languageKey: LANGUAGE_KEY, themeKey: THEME_KEY, seedFlag: 'lucky-games-e2e-seed' },
  );
}

async function expectCatalogReady(page: Page) {
  await expect(page.getByRole('heading', { name: 'Game library' })).toBeVisible();
  const clawLink = page.getByRole('link', { name: /Claw Machine/i });
  const templeLink = page.getByRole('link', { name: /Crowns of Kemet/i });
  await expect(clawLink).toBeVisible();
  await expect(templeLink).toBeVisible();
  await expect(clawLink).toHaveAttribute('href', '/games/claw-machine');
  await expect(templeLink).toHaveAttribute('href', '/games/egypt-slot');
}

test.describe('React application', () => {
  test.beforeEach(async ({ page }) => {
    await seedEnglishDark(page);
  });

  test('shows both catalog game titles with destination links', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await page.goto('/');
    await expectCatalogReady(page);
    await expect(page).toHaveURL(/\/$/);
    assertClean();
  });

  test('persists theme and language after reload', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await page.goto('/');
    await expectCatalogReady(page);
    await expect(page.locator('[data-theme="dark"]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(page.locator('[data-theme="light"]')).toBeVisible();

    await page.getByRole('button', { name: 'Switch language to Russian' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('heading', { name: 'Каталог игр' })).toBeVisible();

    await expect
      .poll(async () => page.evaluate((key) => window.localStorage.getItem(key), THEME_KEY))
      .toBe('light');
    await expect
      .poll(async () => page.evaluate((key) => window.localStorage.getItem(key), LANGUAGE_KEY))
      .toBe('ru');

    await page.reload();
    await expect(page.locator('[data-theme="light"]')).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
    await expect(page.getByRole('heading', { name: 'Каталог игр' })).toBeVisible();
    expect(await page.evaluate((key) => window.localStorage.getItem(key), THEME_KEY)).toBe('light');
    expect(await page.evaluate((key) => window.localStorage.getItem(key), LANGUAGE_KEY)).toBe('ru');
    assertClean();
  });

  test('navigates to About, unknown route, and back to catalog', async ({ page }) => {
    const assertClean = attachUnexpectedErrorGuards(page);
    await page.goto('/');
    await expectCatalogReady(page);

    await page.getByRole('link', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole('heading', { name: 'A collection of demo games' })).toBeVisible();

    await page.goto('/unknown-route');
    await expect(page).toHaveURL(/\/unknown-route$/);
    await expect(
      page.getByRole('heading', { name: 'Looks like you took a wrong turn' }),
    ).toBeVisible();

    await page.getByRole('link', { name: 'Back to the catalog' }).click();
    await expect(page).toHaveURL(/\/$/);
    await expectCatalogReady(page);
    assertClean();
  });
});
