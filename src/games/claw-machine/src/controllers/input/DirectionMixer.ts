import { HUD_DIRECTION_TO_AXIS } from './inputBindings';
import type { AxisBinding, HudMoveDirection, InputVector } from './inputTypes';

const ZERO_DIRECTION: InputVector = { x: 0, y: 0 };

export class DirectionMixer {
  private readonly keyboardBindings = new Map<string, AxisBinding>();
  private readonly hudDirections = new Set<HudMoveDirection>();
  private joystickDirection: InputVector = ZERO_DIRECTION;

  pressKey(code: string, binding: AxisBinding): void {
    this.keyboardBindings.set(code, binding);
  }

  releaseKey(code: string): void {
    this.keyboardBindings.delete(code);
  }

  pressHudDirection(direction: HudMoveDirection): void {
    this.hudDirections.add(direction);
  }

  releaseHudDirection(direction: HudMoveDirection): void {
    this.hudDirections.delete(direction);
  }

  setJoystickDirection(direction: InputVector): void {
    this.joystickDirection = {
      x: clampAxis(direction.x),
      y: clampAxis(direction.y),
    };
  }

  reset(): void {
    this.keyboardBindings.clear();
    this.hudDirections.clear();
    this.joystickDirection = ZERO_DIRECTION;
  }

  getDirection(): InputVector {
    const keyboard = sumAxes(this.keyboardBindings.values());
    const hud = sumAxes(
      [...this.hudDirections].map((direction) => HUD_DIRECTION_TO_AXIS[direction]),
    );

    return {
      x: clampAxis(keyboard.x + hud.x + this.joystickDirection.x),
      y: clampAxis(keyboard.y + hud.y + this.joystickDirection.y),
    };
  }
}

function sumAxes(bindings: Iterable<AxisBinding>): InputVector {
  let x = 0;
  let y = 0;

  for (const binding of bindings) {
    if (binding.axis === 'x') {
      x += binding.value;
    } else {
      y += binding.value;
    }
  }

  return { x, y };
}

function clampAxis(value: number): number {
  return Math.max(-1, Math.min(1, value));
}
