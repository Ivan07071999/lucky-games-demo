import { describe, expect, it } from 'vitest';

import { PRIZE_FLOOR_BOUNDS } from '../../src/components/prize-hatch';
import { MAIN_SCENE_POSITIONS, calculateMainSceneLayout } from '../../src/scene/mainSceneLayout';

describe('MAIN_SCENE_POSITIONS', () => {
  it('exposes fixed control and cabinet anchor coordinates', () => {
    expect(MAIN_SCENE_POSITIONS.joystick).toEqual({ x: 180, y: 280 });
    expect(MAIN_SCENE_POSITIONS.dropButton).toEqual({ x: 0, y: 280 });
    expect(MAIN_SCENE_POSITIONS.resetButton).toEqual({ x: 180, y: -450 });
    expect(MAIN_SCENE_POSITIONS.connectorCeilingY).toBe(-420);
  });
});

describe('calculateMainSceneLayout', () => {
  const bgW = 1920;
  const bgH = 1080;

  it('centers background and uses cover scaling', () => {
    const layout = calculateMainSceneLayout(1024, 768, bgW, bgH);
    expect(layout.background.x).toBe(512);
    expect(layout.background.y).toBe(384);
    expect(layout.background.scale).toBeCloseTo(Math.max(1024 / bgW, 768 / bgH));
  });

  it('clamps cabinet y inside computed top and prize-bottom bounds', () => {
    const height = 900;
    const width = 800;
    const layout = calculateMainSceneLayout(width, height, bgW, bgH);
    const prizeBottomY = MAIN_SCENE_POSITIONS.prizeHatch.y + PRIZE_FLOOR_BOUNDS.bottom;
    const highestY = 20 - -715 * layout.cabinet.scale;
    const lowestY = height - 4 - prizeBottomY * layout.cabinet.scale;

    expect(layout.cabinet.y).toBeGreaterThanOrEqual(highestY);
    expect(layout.cabinet.y).toBeLessThanOrEqual(lowestY);
    expect(layout.cabinet.scale).toBeGreaterThan(0);
  });

  it('reduces cabinet scale on narrow viewports so prize hatch fits horizontally', () => {
    const narrow = calculateMainSceneLayout(360, 900, bgW, bgH);
    const wide = calculateMainSceneLayout(1200, 900, bgW, bgH);
    expect(narrow.cabinet.scale).toBeLessThan(wide.cabinet.scale);
  });

  it('keeps cabinet horizontally centered', () => {
    const layout = calculateMainSceneLayout(640, 960, bgW, bgH);
    expect(layout.cabinet.x).toBe(320);
  });

  it('handles minimum 1px height without division issues', () => {
    const layout = calculateMainSceneLayout(400, 1, bgW, bgH);
    expect(Number.isFinite(layout.cabinet.y)).toBe(true);
    expect(Number.isFinite(layout.cabinet.scale)).toBe(true);
  });
});
