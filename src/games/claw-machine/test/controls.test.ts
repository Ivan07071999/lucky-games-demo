import { Graphics } from 'pixi.js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { DropButton } from '../src/components/drop-button';
import { Joystick } from '../src/components/joystick';
import { InputController, type InputVector } from '../src/controllers/InputController';
import { ClawPhaseName } from '../src/fsm';
import { MachineControlsView } from '../src/scene/MachineControlsView';
import { GameStore } from '../src/stores/GameStore';
import {
  createTestTexture,
  federatedPointerEvent,
  findDisplayInstance,
  findGraphicsIn,
} from './setup/pixi';

function pressKey(code: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, ...init }));
}

function releaseKey(code: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
}

function createControlsStack(): {
  store: GameStore;
  input: InputController;
  view: MachineControlsView;
  onDirection: ReturnType<typeof vi.fn<(direction: InputVector) => void>>;
  onDrop: ReturnType<typeof vi.fn<() => void>>;
  refreshHud: () => void;
} {
  const store = new GameStore();
  const onDirection = vi.fn<(direction: InputVector) => void>();
  const onDrop = vi.fn<() => void>();
  const view = new MachineControlsView(
    {
      gate: createTestTexture(115, 53),
      lever: createTestTexture(34, 84),
    },
    {
      base: createTestTexture(126, 62),
      cap: createTestTexture(60, 40),
    },
  );
  const input = new InputController({
    onDirectionChange: onDirection,
    onDropRequested: () => {
      if (store.canDrop) {
        onDrop();
      }
    },
  });
  view.setActionHandlers({
    onDrop: () => input.requestDrop(),
    onJoystickMove: (direction) => input.setJoystickDirection(direction),
    onReset: () => undefined,
  });

  const refreshHud = (): void => {
    view.update({
      dropEnabled: store.canDrop,
      directionsEnabled: store.canMove,
    });
  };

  return { store, input, view, onDirection, onDrop, refreshHud };
}

describe('claw controls (keyboard, joystick, HUD)', () => {
  let onDirection: ReturnType<typeof vi.fn<(direction: InputVector) => void>>;
  let onDrop: ReturnType<typeof vi.fn<() => void>>;
  let controller: InputController;

  beforeEach(() => {
    onDirection = vi.fn();
    onDrop = vi.fn();
    controller = new InputController({
      onDirectionChange: onDirection,
      onDropRequested: onDrop,
    });
  });

  afterEach(() => {
    controller.stop();
  });

  it('drives movement from arrow keys and WASD with release semantics', () => {
    controller.start();

    pressKey('ArrowRight');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 1, y: 0 });

    pressKey('KeyW');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 1, y: -1 });

    releaseKey('ArrowRight');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: -1 });

    releaseKey('KeyW');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('cancels opposite horizontal keys so no net movement remains', () => {
    controller.start();

    pressKey('KeyA');
    pressKey('KeyD');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('clears held input on blur and ignores input while stopped', () => {
    controller.start();
    pressKey('ArrowLeft');
    expect(onDirection).toHaveBeenLastCalledWith({ x: -1, y: 0 });

    window.dispatchEvent(new Event('blur'));
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: 0 });

    controller.stop();
    onDirection.mockClear();
    pressKey('ArrowRight');
    expect(onDirection).not.toHaveBeenCalled();
  });

  it('ignores keyboard while an editable element is focused', () => {
    controller.start();
    const textarea = document.createElement('textarea');
    document.body.append(textarea);
    textarea.focus();

    pressKey('Space');
    pressKey('ArrowUp');
    expect(onDrop).not.toHaveBeenCalled();
    expect(onDirection).not.toHaveBeenCalled();

    textarea.remove();
    textarea.blur();
    document.body.focus();
    pressKey('ArrowUp');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: -1 });
  });

  it('gives HUD pad priority over joystick on the shared axis', () => {
    controller.start();

    controller.setJoystickDirection({ x: 0, y: 1 });
    controller.pressDirection('up');
    expect(onDirection).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('fires drop from Enter once and ignores key repeat', () => {
    controller.start();

    pressKey('Enter');
    expect(onDrop).toHaveBeenCalledTimes(1);

    pressKey('Enter', { repeat: true });
    pressKey('Space', { repeat: true });
    expect(onDrop).toHaveBeenCalledTimes(1);
  });

  it('clamps joystick axes and suppresses duplicate callbacks', () => {
    controller.start();

    controller.setJoystickDirection({ x: 5, y: -3 });
    expect(onDirection).toHaveBeenLastCalledWith({ x: 1, y: -1 });

    const callsAfterFullSpeed = onDirection.mock.calls.length;
    controller.setJoystickDirection({ x: 1, y: -1 });
    expect(onDirection.mock.calls.length).toBe(callsAfterFullSpeed);
  });

  it('reports zero direction inside the joystick dead zone and full speed outside it', () => {
    const joystick = new Joystick({
      gate: createTestTexture(115, 53),
      lever: createTestTexture(34, 84),
    });
    const handler = vi.fn();
    joystick.setDirectionHandler(handler);
    joystick.setEnabled(true);
    const hit = findGraphicsIn(joystick);
    expect(hit).toBeInstanceOf(Graphics);

    const center = { x: 0, y: 0 };
    hit!.emit('pointerdown', federatedPointerEvent({ pointerId: 2, global: center }));
    hit!.emit('globalpointermove', federatedPointerEvent({ pointerId: 2, global: center }));
    const inDeadZone = handler.mock.calls.at(-1)?.[0] as InputVector;
    expect(inDeadZone).toEqual({ x: 0, y: 0 });

    hit!.emit(
      'globalpointermove',
      federatedPointerEvent({ pointerId: 2, global: { x: 64, y: 36 } }),
    );
    const active = handler.mock.calls.at(-1)?.[0] as InputVector;
    expect(Math.hypot(active.x, active.y)).toBeGreaterThan(0.5);
    expect(Math.hypot(active.x, active.y)).toBeLessThanOrEqual(1.01);

    hit!.emit('pointerup', federatedPointerEvent({ pointerId: 2 }));
    expect(handler).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('disables HUD widgets and drop gating whenever the store leaves idle', () => {
    const stack = createControlsStack();
    stack.input.start();
    stack.store.setPhase(ClawPhaseName.idle);
    stack.refreshHud();

    const joystick = findDisplayInstance(stack.view.interiorLayer, Joystick);
    const dropButton = findDisplayInstance(stack.view.interiorLayer, DropButton);
    expect(joystick?.alpha).toBe(1);

    stack.store.tryBeginDropCycle();
    stack.refreshHud();
    expect(findGraphicsIn(joystick!)?.eventMode).toBe('none');
    expect(dropButton?.alpha).toBeCloseTo(0.68, 1);

    stack.onDrop.mockClear();
    pressKey('Enter');
    expect(stack.onDrop).not.toHaveBeenCalled();
  });

  it('removes keyboard listeners after stop so late keys are ignored', () => {
    controller.start();
    pressKey('ArrowDown');
    expect(onDirection).toHaveBeenCalled();

    onDirection.mockClear();
    controller.stop();
    onDirection.mockClear();
    pressKey('ArrowDown');
    expect(onDirection).not.toHaveBeenCalled();
  });
});
