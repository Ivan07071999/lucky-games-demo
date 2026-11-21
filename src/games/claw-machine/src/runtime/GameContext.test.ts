import type { Application } from 'pixi.js';
import { describe, expect, it } from 'vitest';
import type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawViewState,
  ClawSceneView,
} from '../scene/clawSceneTypes';
import { GameContext } from './GameContext';

describe('GameContext', () => {
  it('moves the claw while a direction is held and starts a drop from the HUD', async () => {
    const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
    const application = {
      ticker: {
        add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
        remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
      },
    } as unknown as Application;
    let handlers: ClawHudActionHandlers = {};
    let claw: ClawViewState | undefined;
    let hud: ClawHudViewState | undefined;
    const scene = {
      setHudActionHandlers: (value: ClawHudActionHandlers) => {
        handlers = value;
      },
      updateClaw: (value: ClawViewState) => {
        claw = value;
      },
      updateToys: () => undefined,
      updateHud: (value: ClawHudViewState) => {
        hud = value;
      },
    } as unknown as ClawSceneView;

    const game = new GameContext(application, scene);
    game.start();
    await Promise.resolve();
    await Promise.resolve();

    const startX = claw?.x;
    handlers.onJoystickMove?.({ x: 1, y: 0 });
    for (const callback of [...callbacks]) callback({ deltaMS: 50 });
    expect(claw?.x).toBeGreaterThan(startX ?? 0);

    handlers.onDrop?.();
    await Promise.resolve();
    await Promise.resolve();
    expect(hud?.dropEnabled).toBe(false);

    game.stop();
    expect(callbacks.size).toBe(0);
  });
});
