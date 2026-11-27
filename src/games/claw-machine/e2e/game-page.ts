import { expect, type Page } from '@playwright/test';

import { CLAW_MACHINE_CONFIG } from '../src/config';
import { projectClaw } from '../src/scene/clawProjection';
import { calculateMainSceneLayout, MAIN_SCENE_POSITIONS } from '../src/scene/mainSceneLayout';

/** Размеры `public/claw-assets/background/background.png` — для расчёта cabinet scale. */
const CLAW_BACKGROUND_ART = { width: 1672, height: 941 } as const;

/** Сколько ждать бутстрапа игры: на CI канвас рисует программный SwiftShader. */
export const BOOT_TIMEOUT_MS = 30_000;

/**
 * Полный цикл клешни: фазы движения и выдачи приза на CI растягиваются относительно реального времени.
 */
export const CYCLE_TIMEOUT_MS = 45_000;

const DROP_BUTTON_CLIP = { width: 52, height: 52 };
const PLAY_FIELD_CLIP = { width: 160, height: 200 };

export const CLAW_ROUTE = '/games/claw-machine';

export const gameCanvas = (page: Page) => page.getByRole('img').locator('canvas');

type CanvasBox = { x: number; y: number; width: number; height: number };

function requireCanvasBox(box: CanvasBox | null): CanvasBox {
  expect(box).not.toBeNull();
  return box as CanvasBox;
}

/** Локальная точка внутри кабинета → координаты указателя на странице (CSS px). */
export function cabinetPointToPage(
  box: CanvasBox,
  localX: number,
  localY: number,
): { x: number; y: number } {
  const layout = calculateMainSceneLayout(
    box.width,
    box.height,
    CLAW_BACKGROUND_ART.width,
    CLAW_BACKGROUND_ART.height,
  );

  return {
    x: box.x + layout.cabinet.x + localX * layout.cabinet.scale,
    y: box.y + layout.cabinet.y + localY * layout.cabinet.scale,
  };
}

async function canvasBox(page: Page): Promise<CanvasBox> {
  const box = await gameCanvas(page).boundingBox();
  return requireCanvasBox(box);
}

export async function playFieldClip(page: Page) {
  const box = await canvasBox(page);
  const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;
  const claw = projectClaw({ ...clawHome, z: zRange.max });
  const center = cabinetPointToPage(box, claw.x, claw.y);

  return {
    x: center.x - PLAY_FIELD_CLIP.width / 2,
    y: center.y - PLAY_FIELD_CLIP.height / 2,
    ...PLAY_FIELD_CLIP,
  };
}

export async function dropButtonClip(page: Page) {
  const box = await canvasBox(page);
  const center = cabinetPointToPage(
    box,
    MAIN_SCENE_POSITIONS.dropButton.x,
    MAIN_SCENE_POSITIONS.dropButton.y,
  );

  return {
    x: center.x - DROP_BUTTON_CLIP.width / 2,
    y: center.y - DROP_BUTTON_CLIP.height / 2,
    ...DROP_BUTTON_CLIP,
  };
}

export async function joystickPointer(page: Page): Promise<{ x: number; y: number }> {
  const box = await canvasBox(page);
  return cabinetPointToPage(box, MAIN_SCENE_POSITIONS.joystick.x, MAIN_SCENE_POSITIONS.joystick.y);
}

export async function resetPointer(page: Page): Promise<{ x: number; y: number }> {
  const box = await canvasBox(page);
  return cabinetPointToPage(
    box,
    MAIN_SCENE_POSITIONS.resetButton.x,
    MAIN_SCENE_POSITIONS.resetButton.y,
  );
}

async function playfieldRespondsToArrow(page: Page): Promise<boolean> {
  const clip = await playFieldClip(page);
  const before = await page.screenshot({ clip });
  await blurKeyboardFocus(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(200);
  await page.keyboard.up('ArrowRight');
  const after = await page.screenshot({ clip });
  return !before.equals(after);
}

const HUD_ENABLE_TIMEOUT_MS = 5_000;

/** Пока HUD в фазе booting, клешня не принимает ввод: Arrow-проверка, затем смена Drop HUD, затем повтор. */
export async function waitForPlayableSession(page: Page): Promise<void> {
  if (await playfieldRespondsToArrow(page)) return;

  const dropClip = await dropButtonClip(page);
  const afterLoader = await page.screenshot({ clip: dropClip });

  try {
    await expect
      .poll(async () => !afterLoader.equals(await page.screenshot({ clip: dropClip })), {
        timeout: HUD_ENABLE_TIMEOUT_MS,
        intervals: [50, 100, 200],
      })
      .toBe(true);
    return;
  } catch {
    await expect
      .poll(async () => playfieldRespondsToArrow(page), {
        timeout: BOOT_TIMEOUT_MS,
        intervals: [100, 200, 500],
      })
      .toBe(true);
  }
}

export async function waitBoot(page: Page): Promise<void> {
  await expect(gameCanvas(page)).toBeVisible({ timeout: BOOT_TIMEOUT_MS });
  await expect(page.getByRole('status')).toBeHidden();
  await expect(page.getByRole('alert')).toBeHidden();
  await waitForPlayableSession(page);
}

export const openGame = async (page: Page): Promise<void> => {
  await page.goto(CLAW_ROUTE);
  await waitBoot(page);
};

export const blurKeyboardFocus = async (page: Page): Promise<void> => {
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
};

/** Пойманный снимок кнопки Drop в покое — альфа 1 против ~0.68 во время цикла. */
export const snapshotIdleDrop = async (page: Page): Promise<Buffer> => {
  const clip = await dropButtonClip(page);
  return page.screenshot({ clip });
};

/** Снимает игровое поле после остановки клешни, чтобы анимация инерции не имитировала Reset. */
export const snapshotStablePlayfield = async (page: Page): Promise<Buffer> => {
  const clip = await playFieldClip(page);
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

  return previous;
};

/** Ждёт возврата заранее смещённой клешни после Reset; промах по кнопке оставляет кадр прежним. */
export const waitForCanvasSessionReset = async (
  page: Page,
  playfieldBeforeReset: Buffer,
): Promise<void> => {
  const clip = await playFieldClip(page);

  await expect
    .poll(async () => !playfieldBeforeReset.equals(await page.screenshot({ clip })), {
      timeout: BOOT_TIMEOUT_MS,
      intervals: [50, 100, 200, 500],
    })
    .toBe(true);

  await waitForPlayableSession(page);
};

export const runCycle = async (page: Page): Promise<void> => {
  const clip = await dropButtonClip(page);
  const idleDrop = await page.screenshot({ clip });

  await blurKeyboardFocus(page);
  await page.keyboard.press('Space');

  await expect
    .poll(async () => {
      const current = await page.screenshot({ clip });
      return !current.equals(idleDrop);
    })
    .toBe(true);

  await expect
    .poll(async () => idleDrop.equals(await page.screenshot({ clip })), {
      timeout: CYCLE_TIMEOUT_MS,
    })
    .toBe(true);
};

export const expectJoystickMotionChangesPlayfield = async (page: Page): Promise<void> => {
  const clip = await playFieldClip(page);
  const before = await page.screenshot({ clip });

  const pointer = await joystickPointer(page);
  await page.mouse.move(pointer.x, pointer.y);
  await page.mouse.down();
  await page.mouse.move(pointer.x + 72, pointer.y, { steps: 6 });
  await page.waitForTimeout(500);
  await page.mouse.up();
  await page.waitForTimeout(1_000);

  const after = await page.screenshot({ clip });
  expect(after.equals(before)).toBe(false);
};

export const expectKeyboardMotionChangesPlayfield = async (page: Page): Promise<void> => {
  const clip = await playFieldClip(page);
  const before = await page.screenshot({ clip });

  await blurKeyboardFocus(page);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  await page.waitForTimeout(300);

  const after = await page.screenshot({ clip });
  expect(after.equals(before)).toBe(false);
};
