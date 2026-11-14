import { describe, expect, it } from 'vitest';
import { CLAW_SCENE_GEOMETRY } from './clawSceneGeometry';
import { computeClawSceneLayout } from './gameLayout';

describe('computeClawSceneLayout', () => {
  it.each([
    [390, 844],
    [320, 568],
    [1280, 720],
  ])('keeps the cabinet centered and visible at %ix%i', (viewportWidth, viewportHeight) => {
    const layout = computeClawSceneLayout({ viewportWidth, viewportHeight });
    const machine = layout.machineBounds;
    const left = layout.rootOffset.x + machine.x * layout.scale;
    const right = left + machine.width * layout.scale;
    const top = layout.rootOffset.y + machine.y * layout.scale;
    const bottom = top + machine.height * layout.scale;

    expect((left + right) / 2).toBeCloseTo(viewportWidth / 2);
    expect(left).toBeGreaterThanOrEqual(layout.geometry.minViewportPadding - 0.001);
    expect(right).toBeLessThanOrEqual(viewportWidth - layout.geometry.minViewportPadding + 0.001);
    expect(top).toBeGreaterThanOrEqual(layout.geometry.minViewportPadding - 0.001);
    expect(bottom).toBeLessThanOrEqual(layout.hudBounds.y + 0.001);
  });

  it('масштабирует сцену целиком и центрирует автомат на широком экране', () => {
    const layout = computeClawSceneLayout({ viewportWidth: 1280, viewportHeight: 720 });

    expect(layout.scale).toBeGreaterThan(0);
    expect(layout.rootOffset.x).toBeGreaterThan(0);
    expect(layout.hudBounds.y + layout.hudBounds.height).toBeLessThanOrEqual(720);
    expect(layout.machineBounds.width).toBe(CLAW_SCENE_GEOMETRY.machine.width);
  });

  it('оставляет HUD внутри viewport на узком экране', () => {
    const layout = computeClawSceneLayout({ viewportWidth: 360, viewportHeight: 640 });

    expect(layout.hudBounds.x).toBeGreaterThanOrEqual(CLAW_SCENE_GEOMETRY.minViewportPadding);
    expect(layout.hudBounds.width).toBeLessThanOrEqual(360);
    expect(layout.scale).toBeLessThan(1.2);
    expect(layout.rootOffset.y).toBeGreaterThanOrEqual(CLAW_SCENE_GEOMETRY.minViewportPadding);
  });

  it('уменьшает масштаб при нехватке высоты', () => {
    const wide = computeClawSceneLayout({ viewportWidth: 400, viewportHeight: 900 });
    const short = computeClawSceneLayout({ viewportWidth: 400, viewportHeight: 420 });

    expect(short.scale).toBeLessThan(wide.scale);
  });
});
