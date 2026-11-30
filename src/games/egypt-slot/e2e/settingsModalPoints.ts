import { calculateModalScale } from '../src/components/popups/shared/modal-layout';
import {
  SETTINGS_MARGIN,
  SETTINGS_PADDING_TOP,
  SETTINGS_PADDING_X,
  getSettingsLayout,
} from '../src/components/popups/game-settings/settings-layout';

const CHECKBOX_MARK_X = 10;
const MODAL_WIDE_BREAKPOINT = 620;

type Viewport = { width: number; height: number };
type Point = { x: number; y: number };

function modalPoint(viewport: Viewport, localX: number, localY: number): Point {
  const wide = viewport.width >= MODAL_WIDE_BREAKPOINT;
  const layout = getSettingsLayout(wide);
  const scale = calculateModalScale(
    viewport.width,
    viewport.height,
    layout.width,
    layout.height,
    SETTINGS_MARGIN,
  );
  return {
    x: viewport.width / 2 + (localX - layout.width / 2) * scale,
    y: viewport.height / 2 + (localY - layout.height / 2) * scale,
  };
}

function spinSectionOrigin(wide: boolean): Point {
  return { x: SETTINGS_PADDING_X, y: wide ? 149 : 141 };
}

function demoSectionOrigin(layout: ReturnType<typeof getSettingsLayout>, wide: boolean): Point {
  return wide ? { x: layout.rightX, y: 149 } : { x: SETTINGS_PADDING_X, y: 620 };
}

function sectionCheckboxPoint(viewport: Viewport, section: Point, offset: Point): Point {
  return modalPoint(viewport, section.x + offset.x + CHECKBOX_MARK_X, section.y + offset.y);
}

export function settingsModalSurfaceClip(viewport: Viewport) {
  const layout = getSettingsLayout(viewport.width >= MODAL_WIDE_BREAKPOINT);
  const anchor = modalPoint(viewport, layout.width / 2, SETTINGS_PADDING_TOP);
  return { x: anchor.x - 120, y: anchor.y - 32, width: 240, height: 64 };
}

export function settingsModalCloseClip(viewport: Viewport) {
  const layout = getSettingsLayout(viewport.width >= MODAL_WIDE_BREAKPOINT);
  const anchor = modalPoint(viewport, layout.width - SETTINGS_PADDING_X, SETTINGS_PADDING_TOP);
  return { x: anchor.x - 24, y: anchor.y - 24, width: 48, height: 48 };
}

export function winCombinationDemoCheckboxPoint(viewport: Viewport): Point {
  const wide = viewport.width >= MODAL_WIDE_BREAKPOINT;
  const layout = getSettingsLayout(wide);
  const section = demoSectionOrigin(layout, wide);
  const offset = { x: 0, y: wide ? 145 : 117 };
  return sectionCheckboxPoint(viewport, section, offset);
}

export function cascadeModeCheckboxPoint(viewport: Viewport): Point {
  const wide = viewport.width >= MODAL_WIDE_BREAKPOINT;
  const section = spinSectionOrigin(wide);
  const offset = { x: 0, y: wide ? 314 : 302 };
  return sectionCheckboxPoint(viewport, section, offset);
}
