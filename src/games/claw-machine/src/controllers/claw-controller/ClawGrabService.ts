import { CLAW_MACHINE_CONFIG } from '../../config';
import { ClawRig, type ClawPosition } from '../../mechanics/ClawRig';
import type { Toy, ToyField } from '../../mechanics/ToyField';
import type { ToyPhysicsWorld } from '../../mechanics/ToyPhysicsWorld';
import { performGrab, type PerformGrabResult } from '../../mechanics/performGrab';
import { previewPickupTarget } from '../../mechanics/pickupRules';

const TOY_HEIGHT_TO_GRAB_Z = 0.6;

export class ClawGrabService {
  private readonly rig: ClawRig;
  private readonly field: ToyField;
  private readonly physics: ToyPhysicsWorld;
  private readonly random: () => number;
  private activeGrabDepthZ = CLAW_MACHINE_CONFIG.gameplay.grabDepthZ;
  private guaranteedRetryToyId: string | null = null;

  constructor(rig: ClawRig, field: ToyField, physics: ToyPhysicsWorld, random: () => number) {
    this.rig = rig;
    this.field = field;
    this.physics = physics;
    this.random = random;
  }

  reset(): void {
    this.activeGrabDepthZ = CLAW_MACHINE_CONFIG.gameplay.grabDepthZ;
    this.guaranteedRetryToyId = null;
  }

  findPickupTargetId(position: ClawPosition, toys: readonly Toy[]): string | null {
    return previewPickupTarget(
      position,
      toys.filter((toy) => toy.state === 'onField' && this.physics.isExposed(toy.id)),
      CLAW_MACHINE_CONFIG.gameplay,
    ).toyId;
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
}
