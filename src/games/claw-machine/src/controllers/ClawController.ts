import type { Application } from 'pixi.js';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig, type ClawPosition } from '../mechanics/ClawRig';
import { ClawSway } from '../mechanics/ClawSway';
import { ToyField } from '../mechanics/ToyField';
import { ToyPhysicsWorld } from '../mechanics/ToyPhysicsWorld';
import { performDeterministicGrab, type PerformGrabResult } from '../mechanics/performGrab';
import { previewPickupTarget } from '../mechanics/pickupRules';
import type { ClawSceneMotionView } from '../scene/clawSceneTypes';
import type { InputVector } from './InputController';

export class ClawController {
  readonly rig = new ClawRig();
  readonly field: ToyField;
  private direction: InputVector = { x: 0, y: 0 };
  private velocity = { x: 0, y: 0 };
  private readonly sway = new ClawSway(this.rig.snapshot().position.x);
  private swayX = 0;
  private readonly physics: ToyPhysicsWorld;
  private physicsAccumulator = 0;
  private readonly application: Application;
  private readonly scene: ClawSceneMotionView;
  private readonly canMove: () => boolean;

  constructor(
    application: Application,
    scene: ClawSceneMotionView,
    canMove: () => boolean,
    field: ToyField = new ToyField(),
  ) {
    this.application = application;
    this.scene = scene;
    this.canMove = canMove;
    this.field = field;
    this.physics = new ToyPhysicsWorld(field);
  }

  start(): void {
    this.sway.reset(this.rig.snapshot().position.x);
    this.swayX = 0;
    this.physicsAccumulator = 0;
    this.application.ticker.add(this.tick);
    this.render();
  }

  stop(): void {
    this.application.ticker.remove(this.tick);
    this.direction = { x: 0, y: 0 };
    this.velocity = { x: 0, y: 0 };
    this.sway.reset(this.rig.snapshot().position.x);
    this.swayX = 0;
  }

  setDirection(direction: InputVector): void {
    this.direction = direction;
  }

  render(): void {
    const snapshot = this.rig.snapshot();
    const toys = this.field.listToys();
    const highlightedId = this.canMove()
      ? previewPickupTarget(
          snapshot.position,
          toys.filter((toy) => toy.state === 'onField' && this.physics.isExposed(toy.id)),
          CLAW_MACHINE_CONFIG.gameplay,
        ).toyId
      : null;
    this.scene.updateClaw({ ...snapshot.position, open: snapshot.isOpen, swayX: this.swayX });
    this.scene.updateToys(
      toys.map((toy) => {
        const carried = toy.state === 'grabbed';
        const motion = this.physics.getMotion(toy.id);
        return {
          id: toy.id,
          kind: toy.kind,
          x: carried ? snapshot.position.x : toy.x,
          y: carried ? snapshot.position.y : toy.y,
          z: carried ? snapshot.position.z : 0,
          height: motion?.height ?? 0,
          rotation: motion?.rotation ?? 0,
          visible: toy.state !== 'delivered',
          carried,
          highlighted: toy.id === highlightedId,
        };
      }),
    );
  }

  tryGrab(): PerformGrabResult {
    return performDeterministicGrab(this.rig, this.field, CLAW_MACHINE_CONFIG.gameplay, (toy) =>
      this.physics.isExposed(toy.id),
    );
  }

  releaseCarriedToy(): string | null {
    const { position } = this.rig.snapshot();
    const id = this.rig.detachCarriedToy();
    if (!id) return null;
    if (!this.physics.release(id, position.x, position.y)) {
      this.field.releaseGrabbed(id);
      return null;
    }
    this.render();
    return id;
  }

  waitForToyOutcome(id: string, signal: AbortSignal): Promise<'delivered' | 'settled' | 'aborted'> {
    return new Promise((resolve) => {
      const finish = (outcome: 'delivered' | 'settled' | 'aborted'): void => {
        this.application.ticker.remove(check);
        signal.removeEventListener('abort', abort);
        resolve(outcome);
      };
      const abort = (): void => finish('aborted');
      const check = (): void => {
        const state = this.field.getToy(id)?.state;
        if (state === 'delivered') finish('delivered');
        else if (state === 'onField' || !state) finish('settled');
      };

      if (signal.aborted) return abort();
      signal.addEventListener('abort', abort, { once: true });
      this.application.ticker.add(check);
      check();
    });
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
    const seconds = Math.min(ticker.deltaMS, 50) / 1000;

    if (this.canMove()) {
      this.moveFromInput(seconds);
    } else {
      this.velocity = { x: 0, y: 0 };
    }

    this.swayX = this.sway.update(this.rig.snapshot().position.x, seconds);
    this.physicsAccumulator += Math.min(ticker.deltaMS, 100) / 1000;
    let steps = 0;
    while (this.physicsAccumulator >= 1 / 60 && steps < 6) {
      this.physics.step(1 / 60);
      this.physicsAccumulator -= 1 / 60;
      steps++;
    }
    if (steps === 6) this.physicsAccumulator = 0;
    this.render();
  };

  private moveFromInput(seconds: number): void {
    const speed = CLAW_MACHINE_CONFIG.presentation.clawMoveSpeedUnitsPerSecond;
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
  }
}
