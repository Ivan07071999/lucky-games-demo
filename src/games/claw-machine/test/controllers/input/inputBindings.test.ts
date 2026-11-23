import { describe, expect, it } from 'vitest';

import {
  DROP_KEYS,
  HUD_DIRECTION_TO_AXIS,
  MOVE_KEY_TO_AXIS,
} from '../../../src/controllers/input/inputBindings';
import type { HudMoveDirection } from '../../../src/controllers/input/inputTypes';

const hudDirections: HudMoveDirection[] = ['left', 'right', 'up', 'down'];

describe('inputBindings', () => {
  it('maps arrow and WASD codes to axis bindings', () => {
    expect(MOVE_KEY_TO_AXIS.ArrowLeft).toEqual({ axis: 'x', value: -1 });
    expect(MOVE_KEY_TO_AXIS.KeyA).toEqual({ axis: 'x', value: -1 });
    expect(MOVE_KEY_TO_AXIS.ArrowRight).toEqual({ axis: 'x', value: 1 });
    expect(MOVE_KEY_TO_AXIS.KeyD).toEqual({ axis: 'x', value: 1 });
    expect(MOVE_KEY_TO_AXIS.ArrowUp).toEqual({ axis: 'y', value: -1 });
    expect(MOVE_KEY_TO_AXIS.KeyW).toEqual({ axis: 'y', value: -1 });
    expect(MOVE_KEY_TO_AXIS.ArrowDown).toEqual({ axis: 'y', value: 1 });
    expect(MOVE_KEY_TO_AXIS.KeyS).toEqual({ axis: 'y', value: 1 });
  });

  it('covers every HUD move direction with a matching axis binding', () => {
    for (const direction of hudDirections) {
      const binding = HUD_DIRECTION_TO_AXIS[direction];
      expect(binding.axis).toMatch(/^[xy]$/);
      expect(Math.abs(binding.value)).toBe(1);
    }

    expect(HUD_DIRECTION_TO_AXIS.left.value).toBe(-1);
    expect(HUD_DIRECTION_TO_AXIS.right.value).toBe(1);
    expect(HUD_DIRECTION_TO_AXIS.up.value).toBe(-1);
    expect(HUD_DIRECTION_TO_AXIS.down.value).toBe(1);
  });

  it('treats Space and Enter as drop keys', () => {
    expect(DROP_KEYS.has('Space')).toBe(true);
    expect(DROP_KEYS.has('Enter')).toBe(true);
    expect(DROP_KEYS.has('KeyE')).toBe(false);
    expect(DROP_KEYS.size).toBe(2);
  });
});
