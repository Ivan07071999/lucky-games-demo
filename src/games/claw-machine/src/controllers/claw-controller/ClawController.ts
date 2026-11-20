import type { Application } from 'pixi.js';
import { ClawRig, type ClawPosition, type ClawRigSnapshot } from '../../mechanics/ClawRig';
import { ToyField, type Toy } from '../../mechanics/ToyField';
import { ToyPhysicsWorld } from '../../mechanics/ToyPhysicsWorld';
import type { PerformGrabResult } from '../../mechanics/performGrab';
import type { ClawSceneMotionView } from '../../scene/clawSceneTypes';
import type { InputVector } from '../InputController';
import { AnimationRunner } from './AnimationRunner';
import { ClawDeliveryController, type ToyFallOutcome } from './ClawDeliveryController';
import { ClawEffects } from './ClawEffects';
import { ClawGrabService } from './ClawGrabService';
import { ClawMovement } from './ClawMovement';
import { ClawScenePresenter } from './ClawScenePresenter';

const PHYSICS_STEP_SECONDS = 1 / 60;
const MAX_PHYSICS_STEPS = 6;

export class ClawController {
  private readonly application: Application;
  private readonly rig = new ClawRig();
  private readonly field: ToyField;
  private readonly physics: ToyPhysicsWorld;
  private readonly animations: AnimationRunner;
  private readonly movement: ClawMovement;
  private readonly grab: ClawGrabService;
  private readonly effects = new ClawEffects();
  private readonly presenter: ClawScenePresenter;
  private readonly delivery: ClawDeliveryController;
  private physicsAccumulator = 0;

  constructor(
    application: Application,
    scene: ClawSceneMotionView,
    canMove: () => boolean,
    field: ToyField = new ToyField(),
    random: () => number = Math.random,
  ) {
    this.application = application;
    this.field = field;
    this.physics = new ToyPhysicsWorld(field);
    this.animations = new AnimationRunner(application);
    this.movement = new ClawMovement(this.rig, canMove, this.animations);
    this.grab = new ClawGrabService(this.rig, field, this.physics, random);
    this.presenter = new ClawScenePresenter(
      scene,
      this.rig,
      field,
      this.physics,
      this.movement,
      this.grab,
      this.effects,
      canMove,
    );
    this.delivery = new ClawDeliveryController(
      application,
      this.rig,
      field,
      this.physics,
      this.movement,
      this.effects,
      random,
      this.render,
    );
  }

  start(): void {
    this.movement.start();
    this.grab.reset();
    this.effects.reset();
    this.physicsAccumulator = 0;
    this.application.ticker.add(this.tick);
    this.render();
  }

  stop(): void {
    this.application.ticker.remove(this.tick);
    this.movement.stop();
    this.grab.reset();
    this.effects.reset();
    this.physicsAccumulator = 0;
  }

  setDirection(direction: InputVector): void {
    this.movement.setDirection(direction);
  }

  snapshot(): ClawRigSnapshot {
    return this.rig.snapshot();
  }

  getToy(id: string): Toy | undefined {
    return this.field.getToy(id);
  }

  openClaw(): void {
    this.rig.setOpen(true);
    this.render();
  }

  closeClaw(): void {
    this.rig.setOpen(false);
    this.render();
  }

  readonly render = (): void => {
    this.presenter.render();
  };

  tryGrab(): PerformGrabResult {
    return this.grab.tryGrab();
  }

  prepareGrabDepth(): number {
    return this.grab.prepareGrabDepth();
  }

  animateFailedGrab(toyId: string, signal: AbortSignal): Promise<void> {
    return this.effects.animateFailedGrab(toyId, signal, this.field, this.animations, this.render);
  }

  releaseCarriedToy(openClaw = true): string | null {
    return this.delivery.releaseCarriedToy(openClaw);
  }

  moveToChute(signal: AbortSignal): Promise<string | null> {
    return this.delivery.moveToChute(signal);
  }

  waitForToyOutcome(id: string, signal: AbortSignal): Promise<ToyFallOutcome> {
    return this.delivery.waitForToyOutcome(id, signal);
  }

  animateTo(
    target: Partial<ClawPosition>,
    durationMs: number,
    signal: AbortSignal,
    onProgress?: (progress: number) => void,
  ): Promise<void> {
    return this.movement.animateTo(target, durationMs, signal, this.render, onProgress);
  }

  private readonly tick = (ticker: { deltaMS: number }): void => {
    const seconds = Math.min(ticker.deltaMS, 50) / 1000;
    this.movement.update(seconds);
    this.stepPhysics(ticker.deltaMS);
    this.effects.updateGlassContact(seconds, this.field, this.physics);
    this.render();
  };

  private stepPhysics(deltaMs: number): void {
    this.physicsAccumulator += Math.min(deltaMs, 100) / 1000;
    let steps = 0;

    while (this.physicsAccumulator >= PHYSICS_STEP_SECONDS && steps < MAX_PHYSICS_STEPS) {
      this.physics.step(PHYSICS_STEP_SECONDS);
      this.physicsAccumulator -= PHYSICS_STEP_SECONDS;
      steps += 1;
    }

    if (steps === MAX_PHYSICS_STEPS) this.physicsAccumulator = 0;
  }
}
