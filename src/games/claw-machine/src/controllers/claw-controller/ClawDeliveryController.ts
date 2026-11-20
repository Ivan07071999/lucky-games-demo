import type { Application } from 'pixi.js';
import { CLAW_MACHINE_CONFIG } from '../../config';
import type { ClawRig } from '../../mechanics/ClawRig';
import type { ToyField } from '../../mechanics/ToyField';
import type { ToyPhysicsWorld } from '../../mechanics/ToyPhysicsWorld';
import { calculateToyReleaseHeight } from '../../scene/clawProjection';
import type { ClawEffects } from './ClawEffects';
import type { ClawMovement } from './ClawMovement';

export type ToyFallOutcome = 'delivered' | 'settled' | 'aborted';

export class ClawDeliveryController {
  private readonly application: Application;
  private readonly rig: ClawRig;
  private readonly field: ToyField;
  private readonly physics: ToyPhysicsWorld;
  private readonly movement: ClawMovement;
  private readonly effects: ClawEffects;
  private readonly random: () => number;
  private readonly render: () => void;

  constructor(
    application: Application,
    rig: ClawRig,
    field: ToyField,
    physics: ToyPhysicsWorld,
    movement: ClawMovement,
    effects: ClawEffects,
    random: () => number,
    render: () => void,
  ) {
    this.application = application;
    this.rig = rig;
    this.field = field;
    this.physics = physics;
    this.movement = movement;
    this.effects = effects;
    this.random = random;
    this.render = render;
  }

  releaseCarriedToy(openClaw = true): string | null {
    const { position } = this.rig.snapshot();
    const releaseHeight = calculateToyReleaseHeight(position);
    const id = this.rig.detachCarriedToy();
    if (!id) return null;

    this.effects.resetGlassContact();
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

    await this.movement.animateTo(
      { x: gameplay.chute.x + gameplay.chute.width / 2, y: gameplay.chute.y },
      presentation.phaseDurationsMs.delivering,
      signal,
      this.render,
      (progress) => {
        if (slipHandled || slipProgress === null || warningStart === null) return;
        if (progress < warningStart) return;

        if (progress < slipProgress) {
          const warningProgress = (progress - warningStart) / (slipProgress - warningStart);
          const rotation =
            Math.sin(warningProgress * Math.PI * 2 * wobbleCycles) * maxRotation * warningProgress;
          this.effects.setCarriedToyRotation(rotation);
          return;
        }

        slipHandled = true;
        this.effects.setCarriedToyRotation(0);
        const safeChuteEdge = gameplay.chute.x - gameplay.toyFootprintRadius;
        if (this.rig.snapshot().position.x < safeChuteEdge) {
          slippedToyId = this.releaseCarriedToy(false);
        }
      },
    );

    this.effects.setCarriedToyRotation(0);
    this.render();
    return slippedToyId;
  }

  waitForToyOutcome(id: string, signal: AbortSignal): Promise<ToyFallOutcome> {
    return new Promise((resolve) => {
      const finish = (outcome: ToyFallOutcome): void => {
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
}
