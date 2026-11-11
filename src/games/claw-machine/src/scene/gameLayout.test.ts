import { describe, expect, it } from 'vitest';
import { CLAW_SCENE_GEOMETRY } from './clawSceneGeometry';
import { computeClawSceneLayout } from './gameLayout';

describe('computeClawSceneLayout', () => {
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
