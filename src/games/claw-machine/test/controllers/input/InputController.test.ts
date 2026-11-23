import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InputController } from '../../../src/controllers/input/InputController';
import type { InputVector } from '../../../src/controllers/input/inputTypes';

function pressKey(code: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, ...init }));
}

function releaseKey(code: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
}

describe('InputController (input module)', () => {
  let onDirectionChange: ReturnType<typeof vi.fn<(direction: InputVector) => void>>;
  let onDropRequested: ReturnType<typeof vi.fn<() => void>>;
  let controller: InputController;

  beforeEach(() => {
    onDirectionChange = vi.fn();
    onDropRequested = vi.fn();
    controller = new InputController({
      onDirectionChange,
      onDropRequested,
    });
  });

  afterEach(() => {
    controller.stop();
  });

  it('ignores HUD, joystick, and drop calls until start', () => {
    controller.pressDirection('left');
    controller.setJoystickDirection({ x: 1, y: 0 });
    controller.requestDrop();

    expect(onDirectionChange).not.toHaveBeenCalled();
    expect(onDropRequested).not.toHaveBeenCalled();
  });

  it('treats start and stop as idempotent', () => {
    controller.start();
    controller.start();

    pressKey('ArrowLeft');
    expect(onDirectionChange).toHaveBeenCalledWith({ x: -1, y: 0 });

    controller.stop();
    controller.stop();

    onDirectionChange.mockClear();
    pressKey('ArrowRight');
    expect(onDirectionChange).not.toHaveBeenCalled();
  });

  it('publishes direction changes from keyboard press and release', () => {
    controller.start();

    pressKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 0 });

    pressKey('ArrowUp');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -1 });

    releaseKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: -1 });

    releaseKey('ArrowUp');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('cancels opposite keyboard axes', () => {
    controller.start();

    pressKey('ArrowLeft');
    pressKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('skips duplicate direction callbacks when the vector is unchanged', () => {
    controller.start();

    pressKey('KeyA');
    const callsAfterPress = onDirectionChange.mock.calls.length;

    pressKey('KeyA', { repeat: true });
    expect(onDirectionChange.mock.calls.length).toBe(callsAfterPress);
  });

  it('drives direction from HUD and joystick with clamping', () => {
    controller.start();

    controller.setJoystickDirection({ x: 2, y: -0.5 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -0.5 });

    onDirectionChange.mockClear();
    controller.setJoystickDirection({ x: 1, y: -0.5 });
    expect(onDirectionChange).not.toHaveBeenCalled();

    controller.pressDirection('up');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -1 });
  });

  it('combines joystick, keyboard, and HUD movement', () => {
    controller.start();

    controller.setJoystickDirection({ x: 0, y: 1 });
    pressKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 1 });

    controller.pressDirection('up');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 0 });
  });

  it('fires drop from keyboard and requestDrop only while started', () => {
    controller.requestDrop();
    expect(onDropRequested).not.toHaveBeenCalled();

    controller.start();
    pressKey('Enter');
    expect(onDropRequested).toHaveBeenCalledTimes(1);

    onDropRequested.mockClear();
    controller.requestDrop();
    expect(onDropRequested).toHaveBeenCalledTimes(1);
  });

  it('clears direction on blur and stop', () => {
    controller.start();
    controller.setJoystickDirection({ x: -1, y: 0 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: -1, y: 0 });

    window.dispatchEvent(new Event('blur'));
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });

    pressKey('ArrowDown');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 1 });

    controller.stop();
    onDirectionChange.mockClear();
    pressKey('ArrowLeft');
    expect(onDirectionChange).not.toHaveBeenCalled();
  });

  it('ignores keyboard when a textarea is focused', () => {
    controller.start();

    const textarea = document.createElement('textarea');
    document.body.append(textarea);
    textarea.focus();

    pressKey('Space');
    pressKey('ArrowUp');
    expect(onDropRequested).not.toHaveBeenCalled();
    expect(onDirectionChange).not.toHaveBeenCalled();

    textarea.remove();
  });
});
