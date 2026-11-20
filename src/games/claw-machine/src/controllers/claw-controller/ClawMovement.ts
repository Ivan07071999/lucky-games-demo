import { CLAW_MACHINE_CONFIG } from '../../config';
import { ClawRig, type ClawPosition } from '../../mechanics/ClawRig';
import { ClawSway } from '../../mechanics/ClawSway';
import type { InputVector } from '../InputController';
import type { AnimationRunner } from './AnimationRunner';

type ProgressHandler = (progress: number) => void;

export class ClawMovement {
  private readonly rig: ClawRig;
  private readonly canMove: () => boolean;
  private readonly animations: AnimationRunner;
  private direction: InputVector = { x: 0, y: 0 };
  private velocity = { x: 0, y: 0 };
  private readonly sway: ClawSway;
  private swayX = 0;

  constructor(rig: ClawRig, canMove: () => boolean, animations: AnimationRunner) {
    this.rig = rig;
    this.canMove = canMove;
    this.animations = animations;
    this.sway = new ClawSway(rig.snapshot().position.x);
  }

  get swayOffsetX(): number {
    return this.swayX;
  }

  start(): void {
    this.direction = { x: 0, y: 0 };
    this.velocity = { x: 0, y: 0 };
    this.sway.reset(this.rig.snapshot().position.x);
    this.swayX = 0;
  }

  stop(): void {
    this.start();
  }

  setDirection(direction: InputVector): void {
    this.direction = direction;
  }

  update(seconds: number): void {
    if (this.canMove()) {
      this.moveFromInput(seconds);
    } else {
      this.velocity = { x: 0, y: 0 };
    }

    this.swayX = this.sway.update(this.rig.snapshot().position.x, seconds);
  }

  animateTo(
    target: Partial<ClawPosition>,
    durationMs: number,
    signal: AbortSignal,
    render: () => void,
    onProgress?: ProgressHandler,
  ): Promise<void> {
    const start = this.rig.snapshot().position;

    return this.animations.run(durationMs, signal, (progress) => {
      const eased = progress * progress * (3 - 2 * progress);
      this.rig.setPosition(
        start.x + ((target.x ?? start.x) - start.x) * eased,
        start.y + ((target.y ?? start.y) - start.y) * eased,
      );
      this.rig.setZ(start.z + ((target.z ?? start.z) - start.z) * eased);
      onProgress?.(eased);
      render();
    });
  }

  private moveFromInput(seconds: number): void {
    const { presentation } = CLAW_MACHINE_CONFIG;
    const speed = presentation.clawMoveSpeedUnitsPerSecond;
    const length = Math.hypot(this.direction.x, this.direction.y);
    const inputScale = length > 1 ? 1 / length : 1;
    const targetX = this.direction.x * inputScale * speed;
    const targetY = this.direction.y * inputScale * speed;
    const gapX = targetX - this.velocity.x;
    const gapY = targetY - this.velocity.y;
    const gap = Math.hypot(gapX, gapY);
    if (gap === 0 && targetX === 0 && targetY === 0) return;

    const acceleration =
      targetX === 0 && targetY === 0
        ? presentation.clawBrakeUnitsPerSecondSquared
        : presentation.clawAccelerationUnitsPerSecondSquared;
    const step = acceleration * seconds;

    if (gap <= step) {
      this.velocity = { x: targetX, y: targetY };
    } else {
      this.velocity = {
        x: this.velocity.x + (gapX / gap) * step,
        y: this.velocity.y + (gapY / gap) * step,
      };
    }

    this.rig.moveBy(this.velocity.x * seconds, this.velocity.y * seconds);
  }
}
