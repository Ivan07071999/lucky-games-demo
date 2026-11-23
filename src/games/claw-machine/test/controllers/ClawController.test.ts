import './claw-controller/canvasJSDOMBoundary';
import type { Application } from 'pixi.js';
import { describe, expect, it } from 'vitest';

import type { ClawSceneView } from '../../src/scene/clawSceneTypes';
import { ClawController } from '../../src/controllers/claw-controller/ClawController';

describe('ClawController', () => {
  it('accelerates while a direction is held and slows after release', () => {
    const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
    const application = {
      ticker: {
        add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
        remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
      },
    } as unknown as Application;
    const scene = {
      updateClaw: () => undefined,
      updateToys: () => undefined,
    } as unknown as ClawSceneView;
    const controller = new ClawController(application, scene, () => true);
    const tick = (): void => {
      for (const callback of [...callbacks]) callback({ deltaMS: 16 });
    };

    controller.start();
    const start = controller.snapshot().position.x;
    controller.setDirection({ x: 1, y: 0 });
    tick();
    const first = controller.snapshot().position.x;
    tick();
    const second = controller.snapshot().position.x;
    expect(second - first).toBeGreaterThan(first - start);

    controller.setDirection({ x: 0, y: 0 });
    tick();
    const third = controller.snapshot().position.x;
    expect(third).toBeGreaterThan(second);
    expect(third - second).toBeLessThan(second - first);

    controller.stop();
    expect(callbacks.size).toBe(0);
  });
});
