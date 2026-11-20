import { CLAW_MACHINE_CONFIG } from '../../config';
import type { ToyField } from '../../mechanics/ToyField';
import type { ToyPhysicsWorld } from '../../mechanics/ToyPhysicsWorld';
import type { AnimationRunner } from './AnimationRunner';

export type ToyPresentationEffect = {
  rotationOverride: number | null;
  rotationOffset: number;
  offsetX: number;
  offsetY: number;
  highlighted: boolean;
  inFrontOfGlass: boolean;
};

export class ClawEffects {
  private failedGrabToyId: string | null = null;
  private failedGrabOffsetY = 0;
  private failedGrabRotation = 0;
  private glassContactToyId: string | null = null;
  private glassContactElapsed = 0;
  private glassContactOffsetX = 0;
  private glassContactRotation = 0;
  private carriedRotation = 0;

  get carriedToyRotation(): number {
    return this.carriedRotation;
  }

  reset(): void {
    this.carriedRotation = 0;
    this.resetFailedGrab();
    this.resetGlassContact();
  }

  setCarriedToyRotation(rotation: number): void {
    this.carriedRotation = rotation;
  }

  getToyEffect(toyId: string): ToyPresentationEffect {
    const failedGrab = toyId === this.failedGrabToyId;
    const glassContact = toyId === this.glassContactToyId;

    return {
      rotationOverride: failedGrab ? this.failedGrabRotation : null,
      rotationOffset: glassContact ? this.glassContactRotation : 0,
      offsetX: glassContact ? this.glassContactOffsetX : 0,
      offsetY: failedGrab ? this.failedGrabOffsetY : 0,
      highlighted: failedGrab,
      inFrontOfGlass: glassContact,
    };
  }

  async animateFailedGrab(
    toyId: string,
    signal: AbortSignal,
    field: ToyField,
    animations: AnimationRunner,
    render: () => void,
  ): Promise<void> {
    const toy = field.getToy(toyId);
    if (!toy || toy.state !== 'onField') return;

    const { durationMs, liftHeight, maxRotation, wobbleCycles } =
      CLAW_MACHINE_CONFIG.presentation.failedGrabAnimation;
    this.failedGrabToyId = toyId;
    render();

    await animations.run(durationMs, signal, (progress) => {
      const envelope = Math.sin(progress * Math.PI);
      this.failedGrabOffsetY = -liftHeight * envelope;
      this.failedGrabRotation =
        Math.sin(progress * Math.PI * 2 * wobbleCycles) * maxRotation * envelope;
      render();
    });

    this.resetFailedGrab();
    render();
  }

  updateGlassContact(seconds: number, field: ToyField, physics: ToyPhysicsWorld): void {
    const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
    const { startHeight, offsetX, maxRotation, frequencyHz } = presentation.glassContactAnimation;
    const chuteEntryX = gameplay.chute.x - gameplay.toyFootprintRadius;
    const contactToy = field.listToys().find((toy) => {
      if (toy.state !== 'falling' || toy.x <= chuteEntryX) return false;
      const motion = physics.getMotion(toy.id);
      return motion !== undefined && motion.height <= startHeight;
    });

    if (!contactToy) {
      this.resetGlassContact();
      return;
    }

    if (contactToy.id !== this.glassContactToyId) {
      this.resetGlassContact();
      this.glassContactToyId = contactToy.id;
    }

    this.glassContactElapsed += seconds;
    const wave = Math.sin(this.glassContactElapsed * Math.PI * 2 * frequencyHz);
    this.glassContactOffsetX = wave * offsetX;
    this.glassContactRotation = wave * maxRotation;
  }

  resetGlassContact(): void {
    this.glassContactToyId = null;
    this.glassContactElapsed = 0;
    this.glassContactOffsetX = 0;
    this.glassContactRotation = 0;
  }

  private resetFailedGrab(): void {
    this.failedGrabToyId = null;
    this.failedGrabOffsetY = 0;
    this.failedGrabRotation = 0;
  }
}
