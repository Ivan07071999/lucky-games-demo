import { expect, type Page } from '@playwright/test';

import { settingsButtonCenterInViewport, spinCenterInViewport } from './layoutPoints';
import {
  cascadeModeCheckboxPoint,
  settingsModalCloseClip,
  settingsModalSurfaceClip,
  winCombinationDemoCheckboxPoint,
} from './settingsModalPoints';

export const BOOT_TIMEOUT_MS = 30_000;
export const ROUND_TIMEOUT_MS = 60_000;
export const EGYPT_SLOT_ROUTE = '/games/egypt-slot';
export const VIEWPORT = { width: 1280, height: 720 } as const;

const SPIN_CLIP_SIZE = 88;
const STATUS_CLIP = { width: 420, height: 140 };
const STATUS_ACTION_Y_OFFSET = 30;

export const SLOT_LOAD_ERROR_MESSAGE = 'Could not load the game. Please try again.';
export const INJECTED_SPIN_ERROR_MESSAGE = 'E2E injected spin failure';

export const gameCanvas = (page: Page) => page.getByRole('img').locator('canvas');

type PagePoint = { x: number; y: number };

type CanvasBox = { x: number; y: number; width: number; height: number };

function requireCanvasBox(box: CanvasBox | null): CanvasBox {
  expect(box).not.toBeNull();
  return box as CanvasBox;
}

async function canvasBox(page: Page): Promise<CanvasBox> {
  const box = await gameCanvas(page).boundingBox();
  return requireCanvasBox(box);
}

function pagePoint(box: CanvasBox, local: PagePoint): PagePoint {
  return { x: box.x + local.x, y: box.y + local.y };
}

export async function spinPagePoint(page: Page): Promise<PagePoint> {
  const box = await canvasBox(page);
  const viewport = page.viewportSize() ?? VIEWPORT;
  return pagePoint(box, spinCenterInViewport(viewport.width, viewport.height));
}

export async function settingsPagePoint(page: Page): Promise<PagePoint> {
  const box = await canvasBox(page);
  const viewport = page.viewportSize() ?? VIEWPORT;
  return pagePoint(box, settingsButtonCenterInViewport(viewport.width, viewport.height));
}

export async function spinButtonClip(page: Page) {
  const center = await spinPagePoint(page);
  return {
    x: center.x - SPIN_CLIP_SIZE / 2,
    y: center.y - SPIN_CLIP_SIZE / 2,
    width: SPIN_CLIP_SIZE,
    height: SPIN_CLIP_SIZE,
  };
}

function isBenignConsoleError(text: string): boolean {
  if (text.includes('Failed to load resource')) return true;
  if (text.startsWith('[vite] failed to connect to websocket')) return true;
  return false;
}

export function attachUnexpectedErrorGuards(page: Page): () => void {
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

export async function waitBoot(page: Page): Promise<void> {
  await expect(gameCanvas(page)).toBeVisible({ timeout: BOOT_TIMEOUT_MS });
  await expect(page.getByRole('status')).toBeHidden({ timeout: BOOT_TIMEOUT_MS });
  await expect(page.getByRole('alert')).toBeHidden();

  const clip = await spinButtonClip(page);
  let previous = await page.screenshot({ clip });

  await expect
    .poll(
      async () => {
        const current = await page.screenshot({ clip });
        const stable = previous.equals(current);
        previous = current;
        return stable;
      },
      { timeout: BOOT_TIMEOUT_MS, intervals: [100, 200, 500] },
    )
    .toBe(true);
}

export const openGame = async (page: Page, query = ''): Promise<void> => {
  await page.setViewportSize(VIEWPORT);
  await page.goto(`${EGYPT_SLOT_ROUTE}${query}`);
  await waitBoot(page);
};

export async function clickAt(page: Page, point: PagePoint): Promise<void> {
  await page.mouse.click(point.x, point.y);
}

export async function clickSpin(page: Page): Promise<void> {
  await clickAt(page, await spinPagePoint(page));
}

export async function expectModalOpens(page: Page, click: () => Promise<void>): Promise<void> {
  const viewport = page.viewportSize() ?? VIEWPORT;
  const surfaceClip = settingsModalSurfaceClip(viewport);
  const closeClip = settingsModalCloseClip(viewport);
  const beforeSurface = await page.screenshot({ clip: surfaceClip });
  const beforeClose = await page.screenshot({ clip: closeClip });

  await click();

  await expect
    .poll(
      async () => {
        const surface = await page.screenshot({ clip: surfaceClip });
        const close = await page.screenshot({ clip: closeClip });
        return !beforeSurface.equals(surface) || !beforeClose.equals(close);
      },
      { timeout: BOOT_TIMEOUT_MS },
    )
    .toBe(true);
}

export async function openSettings(page: Page): Promise<void> {
  await expectModalOpens(page, async () => {
    await clickAt(page, await settingsPagePoint(page));
  });
}

export async function closeSettings(page: Page): Promise<void> {
  await page.keyboard.press('Escape');
}

export async function enableWinCombinationDemo(page: Page): Promise<void> {
  const viewport = page.viewportSize() ?? VIEWPORT;
  await clickAt(page, winCombinationDemoCheckboxPoint(viewport));
}

export async function selectCascadeMode(page: Page): Promise<void> {
  const viewport = page.viewportSize() ?? VIEWPORT;
  await clickAt(page, cascadeModeCheckboxPoint(viewport));
}

export async function runSpinToIdle(page: Page, timeout = ROUND_TIMEOUT_MS): Promise<void> {
  const clip = await spinButtonClip(page);
  const idleSpin = await page.screenshot({ clip });

  await clickSpin(page);

  await expect
    .poll(async () => !idleSpin.equals(await page.screenshot({ clip })), { timeout: 10_000 })
    .toBe(true);

  await expect
    .poll(async () => idleSpin.equals(await page.screenshot({ clip })), {
      timeout,
      intervals: [100, 200, 500, 1_000],
    })
    .toBe(true);
}

export async function quickStopActiveSpin(page: Page): Promise<void> {
  const clip = await spinButtonClip(page);
  const idleSpin = await page.screenshot({ clip });
  await clickSpin(page);

  await expect
    .poll(async () => !idleSpin.equals(await page.screenshot({ clip })), { timeout: 10_000 })
    .toBe(true);

  await clickSpin(page);

  await expect
    .poll(async () => idleSpin.equals(await page.screenshot({ clip })), {
      timeout: ROUND_TIMEOUT_MS,
      intervals: [100, 200, 500, 1_000],
    })
    .toBe(true);
}

export async function statusMessageClip(page: Page) {
  const viewport = page.viewportSize() ?? VIEWPORT;
  return {
    x: viewport.width / 2 - STATUS_CLIP.width / 2,
    y: viewport.height / 2 - STATUS_CLIP.height / 2,
    ...STATUS_CLIP,
  };
}

export async function expectCanvasStatusOverlay(page: Page, baseline?: Buffer): Promise<void> {
  const clip = await statusMessageClip(page);
  const before = baseline ?? (await page.screenshot({ clip }));

  await expect
    .poll(async () => !before.equals(await page.screenshot({ clip })), {
      timeout: ROUND_TIMEOUT_MS,
    })
    .toBe(true);
}

export function canvasStatusRetryPoint(page: Page): PagePoint {
  const viewport = page.viewportSize() ?? VIEWPORT;
  return {
    x: viewport.width / 2,
    y: viewport.height / 2 + STATUS_ACTION_Y_OFFSET,
  };
}

export type SpinWebSocketFailureHandle = {
  spinErrorResponses: () => number;
};

export async function installSpinWebSocketFailure(page: Page): Promise<SpinWebSocketFailureHandle> {
  let errorResponses = 0;

  await page.routeWebSocket(/\/api\/slot\/ws\b/, (ws) => {
    const server = ws.connectToServer();

    ws.onMessage((message) => {
      const text = String(message);
      let command: { type?: string; requestId?: string };
      try {
        command = JSON.parse(text) as { type?: string; requestId?: string };
      } catch {
        server.send(message);
        return;
      }
      if (command.type === 'SPIN' || command.type === 'FREE_SPIN') {
        errorResponses += 1;
        ws.send(
          JSON.stringify({
            type: 'ERROR',
            requestId: command.requestId ?? null,
            code: 'INTERNAL_ERROR',
            message: INJECTED_SPIN_ERROR_MESSAGE,
          }),
        );
        return;
      }
      server.send(message);
    });

    server.onMessage((message) => {
      ws.send(message);
    });
  });

  return { spinErrorResponses: () => errorResponses };
}
