import type { Application } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';
import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawSceneView } from '../scene/clawSceneTypes';
import { PrizeController } from './PrizeController';

describe('PrizeController', () => {
  it('shows the prize in the chute and clears the animation after delivery', async () => {
    const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
    const application = {
      ticker: {
        add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
        remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
      },
    } as unknown as Application;
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    } as unknown as ClawSceneView;
    const controller = new PrizeController(application, scene);

    const delivery = controller.present('skeleton', new AbortController().signal);
    expect(scene.showPrize).toHaveBeenCalledWith('skeleton');
    const halfDuration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs / 2;
    for (const callback of [...callbacks]) callback({ deltaMS: halfDuration });
    expect(scene.setPrizeProgress).toHaveBeenCalledWith(0.5);
    for (const callback of [...callbacks]) callback({ deltaMS: halfDuration });
    await delivery;

    expect(scene.hidePrize).toHaveBeenCalledOnce();
    expect(callbacks.size).toBe(0);
  });
});
