import { describe, expect, it } from 'vitest';
import { computeClawSceneLayout } from './gameLayout';
import { computeHudContentLayout } from './hudContentLayout';

describe('computeHudContentLayout', () => {
  it.each([320, 360])('не перекрывает info и drop при ширине viewport %i', (viewportWidth) => {
    const layout = computeClawSceneLayout({ viewportWidth, viewportHeight: 640 });
    const hud = computeHudContentLayout(layout);

    expect(hud.infoBounds.right).toBeLessThanOrEqual(hud.dropBounds.x);
    expect(hud.padBounds.right).toBeLessThanOrEqual(hud.infoBounds.x);
    expect(hud.dropBounds.right).toBeLessThanOrEqual(
      layout.viewportWidth - layout.geometry.minViewportPadding,
    );
  });
});
