import type { Application } from 'pixi.js';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig, type ClawPosition } from '../mechanics/ClawRig';
import { ToyField } from '../mechanics/ToyField';
import type { ClawSceneView } from '../scene/clawSceneTypes';
import type { InputVector } from './InputController';

export class ClawController {
  readonly rig = new ClawRig();
  readonly field = new ToyField();
  private direction: InputVector = { x: 0, y: 0 };
  private velocity = { x: 0, y: 0 };
  private readonly application: Application;
  private readonly scene: ClawSceneView;
  private readonly canMove: () => boolean;

  constructor(application: Application, scene: ClawSceneView, canMove: () => boolean) {
    this.application = application;
    this.scene = scene;
    this.canMove = canMove;
  }

  start(): void {
    this.application.ticker.add(this.tick);
    this.render();
  }

  stop(): void {
    this.application.ticker.remove(this.tick);
    this.direction = { x: 0, y: 0 };
    this.velocity = { x: 0, y: 0 };
  }

  setDirection(direction: InputVector): void {
    this.direction = direction;
  }

  render(): void {
    const snapshot = this.rig.snapshot();
    this.scene.updateClaw({ ...snapshot.position, open: snapshot.isOpen });
    this.scene.updateToys(
      this.field.listToys().map((toy) => ({
        id: toy.id,
        kind: toy.kind,
        x: toy.state === 'grabbed' ? snapshot.position.x : toy.x,
        y: toy.state === 'grabbed' ? snapshot.position.y : toy.y,
        z: toy.state === 'grabbed' ? snapshot.position.z : 0,
        visible: toy.state !== 'delivered',
      })),
    );
  }

  animateTo(target: Partial<ClawPosition>, durationMs: number, signal: AbortSignal): Promise<void> {
    const start = this.rig.snapshot().position;
    let elapsed = 0;

    return new Promise((resolve) => {
      const finish = (): void => {
        this.application.ticker.remove(update);
        signal.removeEventListener('abort', finish);
        resolve();
      };
      const update = (ticker: { deltaMS: number }): void => {
        elapsed += ticker.deltaMS;
        const progress = Math.min(1, elapsed / durationMs);
        const eased = progress * progress * (3 - 2 * progress);
        this.rig.setPosition(
          start.x + ((target.x ?? start.x) - start.x) * eased,
          start.y + ((target.y ?? start.y) - start.y) * eased,
        );
        this.rig.setZ(start.z + ((target.z ?? start.z) - start.z) * eased);
        this.render();
        if (progress === 1) finish();
      };

      if (signal.aborted) {
        resolve();
        return;
      }
      signal.addEventListener('abort', finish, { once: true });
      this.application.ticker.add(update);
    });
  }

  private readonly tick = (ticker: { deltaMS: number }): void => {
    if (!this.canMove()) {
      this.velocity = { x: 0, y: 0 };
      return;
    }
    const speed = CLAW_MACHINE_CONFIG.presentation.clawMoveSpeedUnitsPerSecond;
    const seconds = Math.min(ticker.deltaMS, 50) / 1000;
    const length = Math.hypot(this.direction.x, this.direction.y) || 1;
    const targetX = (this.direction.x / length) * speed;
    const targetY = (this.direction.y / length) * speed;
    const gapX = targetX - this.velocity.x;
    const gapY = targetY - this.velocity.y;
    const gap = Math.hypot(gapX, gapY);
    if (gap === 0 && targetX === 0 && targetY === 0) return;

    const { presentation } = CLAW_MACHINE_CONFIG;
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
    this.render();
  };
}
