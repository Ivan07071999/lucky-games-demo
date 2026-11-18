import type { Application } from 'pixi.js';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig, type ClawPosition } from '../mechanics/ClawRig';
import { ClawSway } from '../mechanics/ClawSway';
import { ToyField, type Toy } from '../mechanics/ToyField';
import { ToyPhysicsWorld } from '../mechanics/ToyPhysicsWorld';
import { performGrab, type PerformGrabResult } from '../mechanics/performGrab';
import { previewPickupTarget } from '../mechanics/pickupRules';
import { calculateToyReleaseHeight } from '../scene/clawProjection';
import type { ClawSceneMotionView } from '../scene/clawSceneTypes';
import type { InputVector } from './InputController';

// Согласует экранный подъём слоя игрушек с диапазоном вертикального движения клешни.
const TOY_HEIGHT_TO_GRAB_Z = 0.6;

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
  private readonly random: () => number;
  private activeGrabDepthZ = CLAW_MACHINE_CONFIG.gameplay.grabDepthZ;
  private carriedToyRotation = 0;
  private failedGrabToyId: string | null = null;
  private failedGrabOffsetY = 0;
  private failedGrabRotation = 0;
  private guaranteedRetryToyId: string | null = null;
  private glassContactToyId: string | null = null;
  private glassContactElapsed = 0;
  private glassContactOffsetX = 0;
  private glassContactRotation = 0;

  constructor(
    application: Application,
    scene: ClawSceneMotionView,
    canMove: () => boolean,
    field: ToyField = new ToyField(),
    random: () => number = Math.random,
  ) {
    this.application = application;
    this.scene = scene;
    this.canMove = canMove;
    this.field = field;
    this.random = random;
    this.physics = new ToyPhysicsWorld(field);
  }

  start(): void {
    this.sway.reset(this.rig.snapshot().position.x);
    this.swayX = 0;
    this.activeGrabDepthZ = CLAW_MACHINE_CONFIG.gameplay.grabDepthZ;
    this.carriedToyRotation = 0;
    this.resetFailedGrabAnimation();
    this.resetGlassContactAnimation();
    this.guaranteedRetryToyId = null;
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
    this.carriedToyRotation = 0;
    this.resetFailedGrabAnimation();
    this.resetGlassContactAnimation();
    this.guaranteedRetryToyId = null;
  }

  setDirection(direction: InputVector): void {
    this.direction = direction;
  }

  render(): void {
    const snapshot = this.rig.snapshot();
    const toys = this.field.listToys();
    const highlightedId = this.canMove() ? this.findPickupTargetId(snapshot.position, toys) : null;
    this.scene.updateClaw({ ...snapshot.position, open: snapshot.isOpen, swayX: this.swayX });
    this.scene.updateToys(
      toys.map((toy) => {
        const carried = toy.state === 'grabbed';
        const failedGrabTarget = toy.id === this.failedGrabToyId;
        const glassContactTarget = toy.id === this.glassContactToyId;
        const motion = this.physics.getMotion(toy.id);
        let rotation = motion?.rotation ?? 0;
        if (carried) rotation = this.carriedToyRotation;
        if (glassContactTarget) rotation += this.glassContactRotation;
        if (failedGrabTarget) rotation = this.failedGrabRotation;

        return {
          id: toy.id,
          kind: toy.kind,
          x: carried ? snapshot.position.x : toy.x,
          y: carried ? snapshot.position.y : toy.y,
          z: carried ? snapshot.position.z : 0,
          height: motion?.height ?? 0,
          rotation,
          offsetX: glassContactTarget ? this.glassContactOffsetX : 0,
          offsetY: failedGrabTarget ? this.failedGrabOffsetY : 0,
          visible: toy.state !== 'delivered',
          carried,
          highlighted: toy.id === highlightedId || failedGrabTarget,
          inFrontOfGlass: glassContactTarget,
        };
      }),
    );
  }

  tryGrab(): PerformGrabResult {
    const { gameplay } = CLAW_MACHINE_CONFIG;
    const targetId = this.findPickupTargetId(this.rig.snapshot().position, this.field.listToys());
    const successChance = targetId === this.guaranteedRetryToyId ? 1 : gameplay.grabSuccessChance;
    const result = performGrab(
      this.rig,
      this.field,
      gameplay,
      (toy) => this.physics.isExposed(toy.id),
      this.activeGrabDepthZ,
      { successChance, random: this.random },
    );

    if (result.attached) {
      this.guaranteedRetryToyId = null;
    } else if (result.candidates[0]) {
      this.guaranteedRetryToyId = result.candidates[0];
    }

    return result;
  }

  prepareGrabDepth(): number {
    const { gameplay } = CLAW_MACHINE_CONFIG;
    const targetId = this.findPickupTargetId(this.rig.snapshot().position, this.field.listToys());
    const targetHeight = targetId ? this.physics.getMotion(targetId)?.height : undefined;
    const heightAboveFloor = Math.max(
      0,
      (targetHeight ?? gameplay.toyFootprintRadius) - gameplay.toyFootprintRadius,
    );
    const targetDepth = gameplay.grabDepthZ + heightAboveFloor * TOY_HEIGHT_TO_GRAB_Z;

    this.activeGrabDepthZ = Math.max(
      gameplay.zRange.min,
      Math.min(gameplay.zRange.max, targetDepth),
    );
    return this.activeGrabDepthZ;
  }

  async animateFailedGrab(toyId: string, signal: AbortSignal): Promise<void> {
    const toy = this.field.getToy(toyId);
    if (!toy || toy.state !== 'onField') return;

    const { durationMs, liftHeight, maxRotation, wobbleCycles } =
      CLAW_MACHINE_CONFIG.presentation.failedGrabAnimation;
    this.failedGrabToyId = toyId;
    this.render();

    await this.animateProgress(durationMs, signal, (progress) => {
      const envelope = Math.sin(progress * Math.PI);
      this.failedGrabOffsetY = -liftHeight * envelope;
      this.failedGrabRotation =
        Math.sin(progress * Math.PI * 2 * wobbleCycles) * maxRotation * envelope;
      this.render();
    });

    this.resetFailedGrabAnimation();
    this.render();
  }

  releaseCarriedToy(openClaw = true): string | null {
    const { position } = this.rig.snapshot();
    const releaseHeight = calculateToyReleaseHeight(position);
    const id = this.rig.detachCarriedToy();
    if (!id) return null;
    this.resetGlassContactAnimation();
    if (!openClaw) this.rig.setOpen(false);
    if (!this.physics.release(id, position.x, position.y, releaseHeight)) {
      this.field.releaseGrabbed(id);
      return null;
    }
    this.render();
    return id;
  }

  async moveToChute(signal: AbortSignal): Promise<string | null> {
    const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
    const carriedToyId = this.rig.snapshot().carriedToyId;
    const willSlip = carriedToyId !== null && this.random() < gameplay.transportSlipChance;
    const { min, max } = presentation.transportSlipProgress;
    const slipProgress = willSlip ? min + (max - min) * this.random() : null;
    const { warningLead, maxRotation, wobbleCycles } = presentation.transportSlipAnimation;
    const warningStart = slipProgress === null ? null : Math.max(0, slipProgress - warningLead);
    let slipHandled = false;
    let slippedToyId: string | null = null;

    await this.animateTo(
      { x: gameplay.chute.x + gameplay.chute.width / 2, y: gameplay.chute.y },
      presentation.phaseDurationsMs.delivering,
      signal,
      (progress) => {
        if (slipHandled || slipProgress === null || warningStart === null) return;
        if (progress < warningStart) return;

        if (progress < slipProgress) {
          const warningProgress = (progress - warningStart) / (slipProgress - warningStart);
          this.carriedToyRotation =
            Math.sin(warningProgress * Math.PI * 2 * wobbleCycles) * maxRotation * warningProgress;
          return;
        }

        slipHandled = true;
        this.carriedToyRotation = 0;
        const safeChuteEdge = gameplay.chute.x - gameplay.toyFootprintRadius;
        if (this.rig.snapshot().position.x < safeChuteEdge) {
          slippedToyId = this.releaseCarriedToy(false);
        }
      },
    );

    this.carriedToyRotation = 0;
    this.render();
    return slippedToyId;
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

  animateTo(
    target: Partial<ClawPosition>,
    durationMs: number,
    signal: AbortSignal,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    const start = this.rig.snapshot().position;
    return this.animateProgress(durationMs, signal, (progress) => {
      const eased = progress * progress * (3 - 2 * progress);
      this.rig.setPosition(
        start.x + ((target.x ?? start.x) - start.x) * eased,
        start.y + ((target.y ?? start.y) - start.y) * eased,
      );
      this.rig.setZ(start.z + ((target.z ?? start.z) - start.z) * eased);
      onProgress?.(eased);
      this.render();
    });
  }

  private animateProgress(
    durationMs: number,
    signal: AbortSignal,
    updateProgress: (progress: number) => void,
  ): Promise<void> {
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
        updateProgress(progress);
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
    this.updateGlassContactAnimation(seconds);
    this.render();
  };

  private moveFromInput(seconds: number): void {
    const speed = CLAW_MACHINE_CONFIG.presentation.clawMoveSpeedUnitsPerSecond;
    const length = Math.hypot(this.direction.x, this.direction.y);
    const inputScale = length > 1 ? 1 / length : 1;
    const targetX = this.direction.x * inputScale * speed;
    const targetY = this.direction.y * inputScale * speed;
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

  private findPickupTargetId(position: ClawPosition, toys: readonly Toy[]): string | null {
    return previewPickupTarget(
      position,
      toys.filter((toy) => toy.state === 'onField' && this.physics.isExposed(toy.id)),
      CLAW_MACHINE_CONFIG.gameplay,
    ).toyId;
  }

  private resetFailedGrabAnimation(): void {
    this.failedGrabToyId = null;
    this.failedGrabOffsetY = 0;
    this.failedGrabRotation = 0;
  }

  private updateGlassContactAnimation(seconds: number): void {
    const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
    const { startHeight, offsetX, maxRotation, frequencyHz } = presentation.glassContactAnimation;
    const chuteEntryX = gameplay.chute.x - gameplay.toyFootprintRadius;
    const contactToy = this.field.listToys().find((toy) => {
      if (toy.state !== 'falling' || toy.x <= chuteEntryX) return false;
      const motion = this.physics.getMotion(toy.id);
      return motion !== undefined && motion.height <= startHeight;
    });

    if (!contactToy) {
      this.resetGlassContactAnimation();
      return;
    }

    if (contactToy.id !== this.glassContactToyId) {
      this.resetGlassContactAnimation();
      this.glassContactToyId = contactToy.id;
    }

    this.glassContactElapsed += seconds;
    const wave = Math.sin(this.glassContactElapsed * Math.PI * 2 * frequencyHz);
    this.glassContactOffsetX = wave * offsetX;
    this.glassContactRotation = wave * maxRotation;
  }

  private resetGlassContactAnimation(): void {
    this.glassContactToyId = null;
    this.glassContactElapsed = 0;
    this.glassContactOffsetX = 0;
    this.glassContactRotation = 0;
  }
}
