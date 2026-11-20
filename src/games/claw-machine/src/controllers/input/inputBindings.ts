import type { AxisBinding, HudMoveDirection } from './inputTypes';

export const MOVE_KEY_TO_AXIS: Readonly<Record<string, AxisBinding>> = {
  ArrowLeft: { axis: 'x', value: -1 },
  KeyA: { axis: 'x', value: -1 },
  ArrowRight: { axis: 'x', value: 1 },
  KeyD: { axis: 'x', value: 1 },
  ArrowUp: { axis: 'y', value: -1 },
  KeyW: { axis: 'y', value: -1 },
  ArrowDown: { axis: 'y', value: 1 },
  KeyS: { axis: 'y', value: 1 },
};

export const HUD_DIRECTION_TO_AXIS: Readonly<Record<HudMoveDirection, AxisBinding>> = {
  left: { axis: 'x', value: -1 },
  right: { axis: 'x', value: 1 },
  up: { axis: 'y', value: -1 },
  down: { axis: 'y', value: 1 },
};

export const DROP_KEYS: ReadonlySet<string> = new Set(['Space', 'Enter']);
