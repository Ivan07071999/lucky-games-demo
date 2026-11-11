import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { InputController, type InputVector } from './InputController';

function pressKey(key: string, init: KeyboardEventInit = {}): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { code: key, bubbles: true, ...init }));
}

function releaseKey(key: string): void {
  window.dispatchEvent(new KeyboardEvent('keyup', { code: key, bubbles: true }));
}

describe('InputController', () => {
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
    controller.start();
  });

  afterEach(() => {
    controller.stop();
  });

  it('maps held arrow keys to a direction and clears on keyup', () => {
    pressKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 0 });

    pressKey('ArrowUp');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -1 });

    releaseKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: -1 });

    releaseKey('ArrowUp');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('ignores keyboard input when focus is in an HTML text control', () => {
    const input = document.createElement('input');
    document.body.append(input);
    input.focus();

    pressKey('ArrowLeft');
    expect(onDirectionChange).not.toHaveBeenCalled();
    expect(onDropRequested).not.toHaveBeenCalled();

    input.remove();
  });

  it('ignores autorepeat keydown and clears direction after a single keyup', () => {
    pressKey('KeyD');
    pressKey('KeyD', { repeat: true });
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: 0 });

    releaseKey('KeyD');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });
  });

  it('cancels opposite keyboard axes when WASD and arrows are held together', () => {
    pressKey('ArrowRight');
    pressKey('KeyA');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });

    releaseKey('ArrowRight');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: -1, y: 0 });
  });

  it('fires drop once per physical key hold and ignores autorepeat', () => {
    pressKey('Space');
    pressKey('Space', { repeat: true });
    pressKey('Space');

    expect(onDropRequested).toHaveBeenCalledTimes(1);

    releaseKey('Space');
    pressKey('Space');
    expect(onDropRequested).toHaveBeenCalledTimes(2);
  });

  it('drives direction and drop from Pixi HUD callbacks', () => {
    controller.pressDirection('left');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: -1, y: 0 });

    controller.pressDirection('down');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: -1, y: 1 });

    controller.releaseDirection('left');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 1 });

    controller.requestDrop();
    expect(onDropRequested).toHaveBeenCalledTimes(1);
  });

  it('merges keyboard and HUD direction inputs', () => {
    pressKey('ArrowRight');
    controller.pressDirection('up');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -1 });
  });

  it('clears direction on window blur and removes listeners on stop', () => {
    pressKey('KeyW');
    controller.pressDirection('right');
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 1, y: -1 });

    window.dispatchEvent(new Event('blur'));
    expect(onDirectionChange).toHaveBeenLastCalledWith({ x: 0, y: 0 });

    controller.stop();
    onDirectionChange.mockClear();
    onDropRequested.mockClear();

    pressKey('KeyD');
    controller.pressDirection('left');
    controller.requestDrop();

    expect(onDirectionChange).not.toHaveBeenCalled();
    expect(onDropRequested).not.toHaveBeenCalled();
  });
});
