import { describe, expect, it, vi } from 'vitest';

import type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawSceneView,
  ClawViewState,
  ToyViewState,
} from '../../src/scene/clawSceneTypes';
import { makeClawState, makeHudHandlers, makeHudState, makeToyState } from './scene-fixtures';

class RecordingSceneView implements ClawSceneView {
  claw: ClawViewState | null = null;
  toys: readonly ToyViewState[] = [];
  hud: ClawHudViewState | null = null;
  handlers: ClawHudActionHandlers | null = null;
  prizeKind: ToyViewState['kind'] | null = null;
  prizeProgress = 0;

  updateClaw(state: ClawViewState): void {
    this.claw = { ...state };
  }

  updateToys(toys: readonly ToyViewState[]): void {
    this.toys = toys.map((toy) => ({ ...toy }));
  }

  setHudActionHandlers(handlers: ClawHudActionHandlers): void {
    this.handlers = handlers;
  }

  updateHud(state: ClawHudViewState): void {
    this.hud = { ...state };
  }

  showPrize(kind: ToyViewState['kind']): void {
    this.prizeKind = kind;
  }

  setPrizeProgress(progress: number): void {
    this.prizeProgress = progress;
  }

  hidePrize(): void {
    this.prizeKind = null;
    this.prizeProgress = 0;
  }
}

describe('claw scene view contracts', () => {
  it('accepts full claw and toy snapshots through motion hooks', () => {
    const view = new RecordingSceneView();
    const claw = makeClawState({ open: false, swayX: 12 });
    const toys = [makeToyState(), makeToyState({ id: 'toy-2', carried: true })];

    view.updateClaw(claw);
    view.updateToys(toys);

    expect(view.claw).toEqual(claw);
    expect(view.toys).toHaveLength(2);
    expect(view.toys[1]?.carried).toBe(true);
  });

  it('routes HUD enablement and optional handlers independently', () => {
    const view = new RecordingSceneView();
    const { handlers, calls } = makeHudHandlers();

    view.setHudActionHandlers(handlers);
    view.updateHud(makeHudState({ dropEnabled: false, directionsEnabled: true }));

    expect(view.hud).toEqual({ dropEnabled: false, directionsEnabled: true });
    view.handlers?.onDrop?.();
    view.handlers?.onReset?.();
    view.handlers?.onJoystickMove?.({ x: 0.5, y: -0.2 });
    expect(calls).toEqual({ drop: 1, reset: 1, joystick: [{ x: 0.5, y: -0.2 }] });
  });

  it('supports prize presentation lifecycle on ClawPrizeView', () => {
    const view = new RecordingSceneView();
    view.showPrize('vampire');
    view.setPrizeProgress(0.42);
    expect(view.prizeKind).toBe('vampire');
    expect(view.prizeProgress).toBeCloseTo(0.42);

    view.hidePrize();
    expect(view.prizeKind).toBeNull();
    expect(view.prizeProgress).toBe(0);
  });

  it('allows omitted optional handler callbacks', () => {
    const noopView: ClawHudActionHandlers = {};
    expect(() => noopView.onDrop?.()).not.toThrow();
    expect(() => noopView.onJoystickMove?.({ x: 0, y: 0 })).not.toThrow();
    expect(vi.isMockFunction(noopView.onReset)).toBe(false);
  });
});
