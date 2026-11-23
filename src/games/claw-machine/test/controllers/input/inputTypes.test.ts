import { describe, expect, it, vi } from 'vitest';

import { InputController } from '../../../src/controllers/input/InputController';
import type {
  AxisBinding,
  HudMoveDirection,
  InputControllerCallbacks,
  InputControllerOptions,
  InputVector,
} from '../../../src/controllers/input/inputTypes';

describe('inputTypes contracts', () => {
  it('accepts InputVector and AxisBinding readonly-compatible shapes', () => {
    const vector: InputVector = { x: 0.5, y: -1 };
    const binding: AxisBinding = { axis: 'x', value: -1 };

    expect(vector.x).toBe(0.5);
    expect(binding.axis).toBe('x');
  });

  it('wires InputControllerOptions to the same callback surface as InputControllerCallbacks', () => {
    const onDirectionChange = vi.fn<(direction: InputVector) => void>();
    const onDropRequested = vi.fn();

    const callbacks: InputControllerCallbacks = { onDirectionChange, onDropRequested };
    const options: InputControllerOptions = callbacks;

    const controller = new InputController(options);
    controller.start();
    controller.requestDrop();

    expect(onDropRequested).toHaveBeenCalledTimes(1);
    controller.stop();
  });

  it('accepts all HudMoveDirection literals through InputController', () => {
    const directions: HudMoveDirection[] = ['left', 'right', 'up', 'down'];
    const onDirectionChange = vi.fn<(direction: InputVector) => void>();
    const controller = new InputController({
      onDirectionChange,
      onDropRequested: vi.fn(),
    });

    controller.start();
    for (const direction of directions) {
      controller.pressDirection(direction);
      controller.releaseDirection(direction);
    }

    expect(onDirectionChange).toHaveBeenCalled();
    controller.stop();
  });
});
