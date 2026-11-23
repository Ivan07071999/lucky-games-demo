import './canvasJSDOMBoundary';
import type { Application } from 'pixi.js';
import { describe, expect, it, vi } from 'vitest';

import type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawViewState,
  ClawSceneMotionView,
} from '../../src/scene/clawSceneTypes';
import { GameContext } from '../../src/runtime/GameContext';

type Harness = {
  application: Application;
  scene: ClawSceneMotionView &
    Partial<{
      setHudActionHandlers(handlers: ClawHudActionHandlers): void;
      updateHud(state: ClawHudViewState): void;
    }>;
  getHandlers: () => ClawHudActionHandlers;
  getClaw: () => ClawViewState | undefined;
  getHud: () => ClawHudViewState | undefined;
  getHudUpdates: () => ClawHudViewState[];
  tick: (deltaMS?: number) => void;
  callbacks: Set<(ticker: { deltaMS: number }) => void>;
};

function createHarness(): Harness {
  const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
  const application = {
    ticker: {
      add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
      remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
    },
  };

  let handlers: ClawHudActionHandlers = {};
  let claw: ClawViewState | undefined;
  const hudUpdates: ClawHudViewState[] = [];

  const scene: Harness['scene'] = {
    setHudActionHandlers: (value) => {
      handlers = value;
    },
    updateClaw: (value) => {
      claw = value;
    },
    updateToys: () => undefined,
    updateHud: (value) => {
      hudUpdates.push(value);
    },
  };

  return {
    application: application as unknown as Application,
    scene,
    getHandlers: () => handlers,
    getClaw: () => claw,
    getHud: () => hudUpdates.at(-1),
    getHudUpdates: () => hudUpdates,
    tick: (deltaMS = 50) => {
      for (const callback of [...callbacks]) callback({ deltaMS });
    },
    callbacks,
  };
}

async function settleIdle(): Promise<void> {
  for (let i = 0; i < 8; i++) await Promise.resolve();
}

describe('GameContext (harness)', () => {
  it('constructs with a motion-only scene and does not require HUD hooks', () => {
    const { application } = createHarness();
    const motionOnly = {
      updateClaw: () => undefined,
      updateToys: () => undefined,
    } satisfies ClawSceneMotionView;

    expect(() => new GameContext(application, motionOnly)).not.toThrow();
  });

  it('wires HUD action handlers during construction before start', () => {
    const { application, scene } = createHarness();
    const setHudActionHandlers = vi.fn(scene.setHudActionHandlers);

    new GameContext(application, { ...scene, setHudActionHandlers });

    expect(setHudActionHandlers).toHaveBeenCalledOnce();
    const wired = setHudActionHandlers.mock.calls[0][0];
    expect(wired.onDrop).toEqual(expect.any(Function));
    expect(wired.onReset).toEqual(expect.any(Function));
    expect(wired.onJoystickMove).toEqual(expect.any(Function));
  });

  it('uses the default onReset when none is provided', () => {
    const { application, scene, getHandlers } = createHarness();

    new GameContext(application, scene);

    expect(() => getHandlers().onReset?.()).not.toThrow();
  });

  it('forwards the constructor onReset to the HUD reset handler', () => {
    const { application, scene, getHandlers } = createHarness();
    const onReset = vi.fn();

    new GameContext(application, scene, onReset);
    getHandlers().onReset?.();

    expect(onReset).toHaveBeenCalledOnce();
  });

  it('enables HUD controls after booting reaches idle', async () => {
    const { application, scene, getHud } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();

    expect(getHud()).toEqual({ dropEnabled: true, directionsEnabled: true });
    await game.stop();
  });

  it('renders claw state during booting before idle', async () => {
    const { application, scene, getClaw } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await Promise.resolve();

    expect(getClaw()).toEqual(
      expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }),
    );
    await game.stop();
  });

  it('ignores repeated HUD drop while the drop cycle is locked', async () => {
    const { application, scene, getHandlers, getHud } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();
    expect(getHud()?.dropEnabled).toBe(true);

    getHandlers().onDrop?.();
    await settleIdle();
    expect(getHud()?.dropEnabled).toBe(false);

    const lockedHud = getHud();
    getHandlers().onDrop?.();
    await Promise.resolve();
    expect(getHud()).toEqual(lockedHud);

    await game.stop();
  });

  it('disables direction controls in the HUD when a drop begins', async () => {
    const { application, scene, getHandlers, getHud } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();
    expect(getHud()).toEqual({ dropEnabled: true, directionsEnabled: true });

    getHandlers().onDrop?.();
    await settleIdle();

    expect(getHud()?.directionsEnabled).toBe(false);
    expect(getHud()?.dropEnabled).toBe(false);
    await game.stop();
  });

  it('allows claw movement from the joystick while idle', async () => {
    const { application, scene, getHandlers, getClaw, tick } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();
    const idleX = getClaw()?.x ?? 0;

    getHandlers().onJoystickMove?.({ x: 1, y: 0 });
    tick();

    expect(getClaw()?.x).toBeGreaterThan(idleX);
    await game.stop();
  });

  it('resolves stop immediately when start was never called', async () => {
    const { application, scene } = createHarness();
    const game = new GameContext(application, scene);

    await expect(game.stop()).resolves.toBeUndefined();
  });

  it('stops ticker subscriptions and input when stopped after start', async () => {
    const { application, scene, callbacks } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();
    expect(callbacks.size).toBeGreaterThan(0);

    game.stop();
    await settleIdle();

    expect(callbacks.size).toBe(0);
  });

  it('keeps separate HUD handler closures per instance', () => {
    const harnessA = createHarness();
    const harnessB = createHarness();
    const onResetA = vi.fn();
    const onResetB = vi.fn();

    new GameContext(harnessA.application, harnessA.scene, onResetA);
    new GameContext(harnessB.application, harnessB.scene, onResetB);

    harnessA.getHandlers().onReset?.();
    harnessB.getHandlers().onReset?.();

    expect(onResetA).toHaveBeenCalledOnce();
    expect(onResetB).toHaveBeenCalledOnce();

    onResetA.mockClear();
    onResetB.mockClear();
    harnessB.getHandlers().onReset?.();
    expect(onResetA).not.toHaveBeenCalled();
    expect(onResetB).toHaveBeenCalledOnce();
  });

  it('refreshes HUD whenever idle phase is entered', async () => {
    const { application, scene, getHudUpdates, getHandlers } = createHarness();
    const game = new GameContext(application, scene);

    game.start();
    await settleIdle();
    const updatesAtIdle = getHudUpdates().length;
    expect(updatesAtIdle).toBeGreaterThan(0);

    getHandlers().onDrop?.();
    await settleIdle();

    expect(getHudUpdates().length).toBeGreaterThan(updatesAtIdle);
    await game.stop();
  });

  it('swallows phase flow failures without rejecting stop', async () => {
    const { application, scene, callbacks } = createHarness();
    let renderCalls = 0;

    const brokenScene = {
      ...scene,
      updateClaw: (value: ClawViewState) => {
        renderCalls += 1;
        if (renderCalls > 1) throw new Error('render failed');
        scene.updateClaw(value);
      },
    };
    const game = new GameContext(application, brokenScene);

    game.start();
    for (let i = 0; i < 20; i++) {
      await Promise.resolve();
    }

    await expect(game.stop()).resolves.toBeUndefined();
    expect(callbacks.size).toBe(0);
  });
});
