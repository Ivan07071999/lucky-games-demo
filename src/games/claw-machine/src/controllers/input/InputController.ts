import { DirectionMixer } from './DirectionMixer';
import { KeyboardInput } from './KeyboardInput';
import type { HudMoveDirection, InputControllerOptions, InputVector } from './inputTypes';

const ZERO_DIRECTION: InputVector = { x: 0, y: 0 };

export class InputController {
  private readonly onDirectionChange: (direction: InputVector) => void;
  private readonly onDropRequested: () => void;
  private readonly directionMixer = new DirectionMixer();
  private readonly keyboard: KeyboardInput;

  private started = false;
  private currentDirection: InputVector = ZERO_DIRECTION;

  constructor(options: InputControllerOptions) {
    this.onDirectionChange = options.onDirectionChange;
    this.onDropRequested = options.onDropRequested;
    this.keyboard = new KeyboardInput({
      onMovePressed: (code, binding) => {
        this.directionMixer.pressKey(code, binding);
        this.syncDirection();
      },
      onMoveReleased: (code) => {
        this.directionMixer.releaseKey(code);
        this.syncDirection();
      },
      onDropRequested: () => this.onDropRequested(),
      onBlur: () => this.resetDirection(),
    });
  }

  start(): void {
    if (this.started) {
      return;
    }

    this.started = true;
    this.keyboard.start();
  }

  stop(): void {
    if (!this.started) {
      return;
    }

    this.started = false;
    this.keyboard.stop();
    this.resetDirection();
  }

  /** Wired from Pixi HUD pointerdown / pointertap on a direction control. */
  pressDirection(direction: HudMoveDirection): void {
    if (!this.started) {
      return;
    }

    this.directionMixer.pressHudDirection(direction);
    this.syncDirection();
  }

  /** Wired from Pixi HUD pointerup / pointercancel on a direction control. */
  releaseDirection(direction: HudMoveDirection): void {
    if (!this.started) {
      return;
    }

    this.directionMixer.releaseHudDirection(direction);
    this.syncDirection();
  }

  /** Wired from Pixi HUD drop control. */
  requestDrop(): void {
    if (this.started) {
      this.onDropRequested();
    }
  }

  setJoystickDirection(direction: InputVector): void {
    if (!this.started) {
      return;
    }

    this.directionMixer.setJoystickDirection(direction);
    this.syncDirection();
  }

  private resetDirection(): void {
    this.directionMixer.reset();
    this.publishDirection(ZERO_DIRECTION);
  }

  private syncDirection(): void {
    this.publishDirection(this.directionMixer.getDirection());
  }

  private publishDirection(direction: InputVector): void {
    if (direction.x === this.currentDirection.x && direction.y === this.currentDirection.y) {
      return;
    }

    this.currentDirection = direction;
    this.onDirectionChange(direction);
  }
}
