import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { MOVE_KEY_TO_AXIS } from '../../../src/controllers/input/inputBindings';
import { KeyboardInput } from '../../../src/controllers/input/KeyboardInput';
import type { AxisBinding } from '../../../src/controllers/input/inputTypes';

function keyDown(code: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...init });
  window.dispatchEvent(event);
  return event;
}

function keyUp(code: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
}

describe('KeyboardInput', () => {
  let onMovePressed: ReturnType<typeof vi.fn<(code: string, binding: AxisBinding) => void>>;
  let onMoveReleased: ReturnType<typeof vi.fn<(code: string) => void>>;
  let onDropRequested: ReturnType<typeof vi.fn<() => void>>;
  let onBlur: ReturnType<typeof vi.fn<() => void>>;
  let keyboard: KeyboardInput;

  beforeEach(() => {
    onMovePressed = vi.fn();
    onMoveReleased = vi.fn();
    onDropRequested = vi.fn();
    onBlur = vi.fn();
    keyboard = new KeyboardInput({
      onMovePressed,
      onMoveReleased,
      onDropRequested,
      onBlur,
    });
  });

  afterEach(() => {
    keyboard.stop();
  });

  it('treats start and stop as idempotent and removes listeners on stop', () => {
    keyboard.start();
    keyboard.start();

    keyDown('ArrowLeft');
    expect(onMovePressed).toHaveBeenCalledTimes(1);

    keyboard.stop();
    keyboard.stop();

    onMovePressed.mockClear();
    keyDown('ArrowRight');
    expect(onMovePressed).not.toHaveBeenCalled();
  });

  it('notifies move press and release for bound keys', () => {
    keyboard.start();

    keyDown('KeyW');
    expect(onMovePressed).toHaveBeenCalledWith('KeyW', MOVE_KEY_TO_AXIS.KeyW);

    keyUp('KeyW');
    expect(onMoveReleased).toHaveBeenCalledWith('KeyW');
  });

  it('ignores repeated keydown and duplicate holds for move keys', () => {
    keyboard.start();

    keyDown('ArrowDown');
    keyDown('ArrowDown', { repeat: true });
    keyDown('ArrowDown');

    expect(onMovePressed).toHaveBeenCalledTimes(1);

    keyUp('ArrowDown');
    onMovePressed.mockClear();
    keyDown('ArrowDown');
    expect(onMovePressed).toHaveBeenCalledTimes(1);
  });

  it('fires drop once per hold and ignores drop key repeat', () => {
    keyboard.start();

    keyDown('Space');
    keyDown('Space', { repeat: true });
    keyDown('Space');

    expect(onDropRequested).toHaveBeenCalledTimes(1);

    keyUp('Space');
    onDropRequested.mockClear();
    keyDown('Enter');
    expect(onDropRequested).toHaveBeenCalledTimes(1);
  });

  it('calls preventDefault for handled move and drop keys', () => {
    keyboard.start();

    const moveEvent = keyDown('KeyA');
    expect(moveEvent.defaultPrevented).toBe(true);

    keyUp('KeyA');

    const dropEvent = keyDown('Space');
    expect(dropEvent.defaultPrevented).toBe(true);
    keyUp('Space');
  });

  it('ignores keyboard when focus is on an editable element', () => {
    keyboard.start();

    const input = document.createElement('input');
    document.body.append(input);
    input.focus();

    keyDown('ArrowUp');
    keyDown('Space');
    expect(onMovePressed).not.toHaveBeenCalled();
    expect(onDropRequested).not.toHaveBeenCalled();

    input.remove();
  });

  it('clears held keys and invokes onBlur when the window blurs', () => {
    keyboard.start();

    keyDown('KeyD');
    expect(onMovePressed).toHaveBeenCalledTimes(1);

    window.dispatchEvent(new Event('blur'));
    expect(onBlur).toHaveBeenCalledTimes(1);

    onMovePressed.mockClear();
    keyDown('KeyD');
    expect(onMovePressed).toHaveBeenCalledTimes(1);
  });
});
