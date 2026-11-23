import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { InputController, type InputVector } from '../../src/controllers/InputController';

function pressKey(key: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: key, bubbles: true, ...init }));
}

describe('InputController (harness)', () => {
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
    expect(onDirectionChange).toHaveBeenCalled();

    controller.stop();
    controller.stop();

    onDirectionChange.mockClear();
    pressKey('ArrowRight');
    expect(onDirectionChange).not.toHaveBeenCalled();
  });

  it('drives direction from setJoystickDirection and clamps axes', () => {
    controller.start();

    controller.setJoystickDirection({ x: 2, y: -0.5 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -0.5 });

    onDirectionChange.mockClear();
    controller.setJoystickDirection({ x: 1, y: -0.5 });
    expect(onDirectionChange).not.toHaveBeenCalled();

    controller.setJoystickDirection({ x: 0, y: 0 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('combines joystick input with keyboard and HUD movement', () => {
    controller.start();

    controller.setJoystickDirection({ x: 0, y: 1 });
    pressKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 1 });

    controller.pressDirection('up');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 0 });
  });

  it('fires drop from Enter and ignores keyboard when a textarea is focused', () => {
    controller.start();

    pressKey('Enter');
    expect(onDropRequested).toHaveBeenCalledTimes(1);

    const textarea = document.createElement('textarea');
    document.body.append(textarea);
    textarea.focus();

    onDropRequested.mockClear();
    onDirectionChange.mockClear();
    pressKey('Space');
    pressKey('ArrowUp');
    expect(onDropRequested).not.toHaveBeenCalled();
    expect(onDirectionChange).not.toHaveBeenCalled();

    textarea.remove();
  });

  it('clears joystick contribution on stop and blur', () => {
    controller.start();
    controller.setJoystickDirection({ x: -1, y: 0 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: -1, y: 0 });

    window.dispatchEvent(new Event('blur'));
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });

    controller.setJoystickDirection({ x: 1, y: 1 });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 1 });

    controller.stop();
    onDirectionChange.mockClear();
    controller.setJoystickDirection({ x: 1, y: 0 });
    expect(onDirectionChange).not.toHaveBeenCalled();
  });
});
