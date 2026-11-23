import type { Application } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { PrizeController } from '../../src/controllers/PrizeController';
import type { ClawPrizeView } from '../../src/scene/clawSceneTypes';

function createTickerHarness(): {
  application: Application;
  callbacks: Set<(ticker: { deltaMS: number }) => void>;
  tick(deltaMS: number): void;
} {
  const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
  const application = {
    ticker: {
      add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
      remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
    },
  } as unknown as Application;

  return {
    application,
    callbacks,
    tick(deltaMS: number): void {
      for (const callback of [...callbacks]) {
        callback({ deltaMS });
      }
    },
  };
}

describe('PrizeController (harness)', () => {
  it('resolves immediately when the signal is already aborted', async () => {
    const { application, callbacks } = createTickerHarness();
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    } as unknown as ClawPrizeView;
    const controller = new PrizeController(application, scene);
    const abortController = new AbortController();
    abortController.abort();

    await controller.present('ghost', abortController.signal);

    expect(scene.showPrize).toHaveBeenCalledWith('ghost');
    expect(scene.hidePrize).toHaveBeenCalledOnce();
    expect(scene.setPrizeProgress).not.toHaveBeenCalled();
    expect(callbacks.size).toBe(0);
  });

  it('stops the ticker and hides the prize when aborted mid-animation', async () => {
    const { application, callbacks, tick } = createTickerHarness();
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    } as unknown as ClawPrizeView;
    const controller = new PrizeController(application, scene);
    const abortController = new AbortController();
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    const delivery = controller.present('vampire', abortController.signal);
    tick(duration / 4);
    abortController.abort();
    await delivery;

    expect(scene.hidePrize).toHaveBeenCalledOnce();
    expect(callbacks.size).toBe(0);
  });

  it('clamps progress to 1 when a single tick exceeds the drop duration', async () => {
    const { application, callbacks, tick } = createTickerHarness();
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    } as unknown as ClawPrizeView;
    const controller = new PrizeController(application, scene);
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    const delivery = controller.present('zombie', new AbortController().signal);
    tick(duration * 2);
    await delivery;

    expect(scene.setPrizeProgress).toHaveBeenLastCalledWith(1);
    expect(scene.hidePrize).toHaveBeenCalledOnce();
    expect(callbacks.size).toBe(0);
  });

  it('tolerates a scene without optional prize hooks', async () => {
    const { application, callbacks, tick } = createTickerHarness();
    const controller = new PrizeController(application, {});
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    const delivery = controller.present('frankenstein', new AbortController().signal);
    tick(duration);
    await expect(delivery).resolves.toBeUndefined();
    expect(callbacks.size).toBe(0);
  });

  it('can run consecutive presentations for different toy kinds', async () => {
    const { application, callbacks, tick } = createTickerHarness();
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    } as unknown as Partial<ClawPrizeView>;
    const controller = new PrizeController(application, scene);
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    const first = controller.present('skeleton', new AbortController().signal);
    tick(duration);
    await first;

    const second = controller.present('frankenstein', new AbortController().signal);
    expect(scene.showPrize).toHaveBeenLastCalledWith('frankenstein');
    tick(duration);
    await second;

    expect(scene.showPrize).toHaveBeenCalledTimes(2);
    expect(scene.hidePrize).toHaveBeenCalledTimes(2);
    expect(callbacks.size).toBe(0);
  });
});
