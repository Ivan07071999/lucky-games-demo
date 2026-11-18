export type InputAxis = number;

export type HudMoveDirection = 'left' | 'right' | 'up' | 'down';

export interface InputVector {
  readonly x: InputAxis;
  readonly y: InputAxis;
}

export interface InputControllerCallbacks {
  readonly onDirectionChange: (direction: InputVector) => void;
  readonly onDropRequested: () => void;
}

export type InputControllerOptions = InputControllerCallbacks;

const ZERO: InputVector = { x: 0, y: 0 };

const MOVE_KEY_TO_AXIS: Readonly<Record<string, { axis: 'x' | 'y'; value: InputAxis }>> = {
  ArrowLeft: { axis: 'x', value: -1 },
  KeyA: { axis: 'x', value: -1 },
  ArrowRight: { axis: 'x', value: 1 },
  KeyD: { axis: 'x', value: 1 },
  ArrowUp: { axis: 'y', value: -1 },
  KeyW: { axis: 'y', value: -1 },
  ArrowDown: { axis: 'y', value: 1 },
  KeyS: { axis: 'y', value: 1 },
};

const HUD_DIRECTION_TO_AXIS: Readonly<
  Record<HudMoveDirection, { axis: 'x' | 'y'; value: InputAxis }>
> = {
  left: { axis: 'x', value: -1 },
  right: { axis: 'x', value: 1 },
  up: { axis: 'y', value: -1 },
  down: { axis: 'y', value: 1 },
};

const DROP_KEYS = new Set(['Space', 'Enter']);

function isEditableElement(element: Element | null): boolean {
  if (!element || !(element instanceof HTMLElement)) {
    return false;
  }

  if (
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement
  ) {
    return true;
  }

  return element.isContentEditable;
}

function isEditableFocus(): boolean {
  return isEditableElement(document.activeElement);
}

function sumAxes(sources: Iterable<{ axis: 'x' | 'y'; value: InputAxis }>): {
  x: number;
  y: number;
} {
  let x = 0;
  let y = 0;
  for (const binding of sources) {
    if (binding.axis === 'x') {
      x += binding.value;
    } else {
      y += binding.value;
    }
  }
  return { x, y };
}

export class InputController {
  private readonly onDirectionChange: (direction: InputVector) => void;
  private readonly onDropRequested: () => void;

  private started = false;
  private currentDirection: InputVector = ZERO;
  private readonly heldMoveKeys = new Set<string>();
  private readonly heldDropKeys = new Set<string>();
  private readonly heldHudDirections = new Set<HudMoveDirection>();
  private joystickDirection: InputVector = ZERO;

  constructor(options: InputControllerOptions) {
    this.onDirectionChange = options.onDirectionChange;
    this.onDropRequested = options.onDropRequested;
  }

  start(): void {
    if (this.started) {
      return;
    }
    this.started = true;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
  }

  stop(): void {
    if (!this.started) {
      return;
    }
    this.started = false;

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);

    this.heldMoveKeys.clear();
    this.heldDropKeys.clear();
    this.heldHudDirections.clear();
    this.joystickDirection = ZERO;
    this.publishDirection(ZERO);
  }

  /** Wired from Pixi HUD pointerdown / pointertap on a direction control. */
  pressDirection(direction: HudMoveDirection): void {
    if (!this.started) {
      return;
    }
    this.heldHudDirections.add(direction);
    this.syncDirection();
  }

  /** Wired from Pixi HUD pointerup / pointercancel on a direction control. */
  releaseDirection(direction: HudMoveDirection): void {
    if (!this.started) {
      return;
    }
    this.heldHudDirections.delete(direction);
    this.syncDirection();
  }

  /** Wired from Pixi HUD drop control. */
  requestDrop(): void {
    if (!this.started) {
      return;
    }
    this.onDropRequested();
  }

  setJoystickDirection(direction: InputVector): void {
    if (!this.started) return;

    this.joystickDirection = {
      x: clampAxis(direction.x),
      y: clampAxis(direction.y),
    };
    this.syncDirection();
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isEditableFocus() || isEditableElement(event.target as Element)) {
      return;
    }

    if (DROP_KEYS.has(event.code)) {
      if (event.repeat || this.heldDropKeys.has(event.code)) {
        return;
      }
      event.preventDefault();
      this.heldDropKeys.add(event.code);
      this.onDropRequested();
      return;
    }

    const binding = MOVE_KEY_TO_AXIS[event.code];
    if (!binding) {
      return;
    }

    if (event.repeat || this.heldMoveKeys.has(event.code)) {
      return;
    }

    event.preventDefault();
    this.heldMoveKeys.add(event.code);
    this.syncDirection();
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    if (DROP_KEYS.has(event.code)) {
      this.heldDropKeys.delete(event.code);
      return;
    }

    const binding = MOVE_KEY_TO_AXIS[event.code];
    if (!binding) {
      return;
    }

    this.heldMoveKeys.delete(event.code);
    this.syncDirection();
  };

  private handleBlur = (): void => {
    this.heldMoveKeys.clear();
    this.heldDropKeys.clear();
    this.heldHudDirections.clear();
    this.joystickDirection = ZERO;
    this.syncDirection();
  };

  private syncDirection(): void {
    const keyboard = sumAxes(
      [...this.heldMoveKeys]
        .map((code) => MOVE_KEY_TO_AXIS[code])
        .filter((binding): binding is NonNullable<typeof binding> => binding != null),
    );
    const hud = sumAxes(
      [...this.heldHudDirections].map((direction) => HUD_DIRECTION_TO_AXIS[direction]),
    );

    const x = clampAxis(keyboard.x + hud.x + this.joystickDirection.x);
    const y = clampAxis(keyboard.y + hud.y + this.joystickDirection.y);
    this.publishDirection({ x, y });
  }

  private publishDirection(direction: InputVector): void {
    if (direction.x === this.currentDirection.x && direction.y === this.currentDirection.y) {
      return;
    }
    this.currentDirection = direction;
    this.onDirectionChange(direction);
  }
}

function clampAxis(value: number): InputAxis {
  return Math.max(-1, Math.min(1, value));
}
