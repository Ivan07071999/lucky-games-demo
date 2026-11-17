import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../config';
import type { ClawRig } from './ClawRig';
import type { Toy, ToyField } from './ToyField';
import { resolvePickupTarget, type PickupAttemptResult } from './pickupRules';

export interface PerformGrabResult extends PickupAttemptResult {
  readonly attached: boolean;
}

export interface GrabAttemptOptions {
  readonly successChance: number;
  readonly random: () => number;
}

const GUARANTEED_GRAB: GrabAttemptOptions = {
  successChance: 1,
  random: () => 0,
};

/**
 * Атомарный детерминированный захват: выбор цели → grab в поле → крепление к клешне.
 */
export function performDeterministicGrab(
  claw: ClawRig,
  field: ToyField,
  gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay,
  canPick: (toy: Toy) => boolean = () => true,
  grabDepthZ: number = gameplay.grabDepthZ,
): PerformGrabResult {
  return performGrab(claw, field, gameplay, canPick, grabDepthZ, GUARANTEED_GRAB);
}

export function performGrab(
  claw: ClawRig,
  field: ToyField,
  gameplay: ClawMachineGameplayConfig,
  canPick: (toy: Toy) => boolean,
  grabDepthZ: number,
  options: GrabAttemptOptions,
): PerformGrabResult {
  const available = field.toysAvailableForPickup().filter(canPick);
  const attempt = resolvePickupTarget(claw, available, gameplay, grabDepthZ);
  if (!attempt.toyId) {
    return { ...attempt, attached: false };
  }
  if (options.random() >= options.successChance) {
    return { toyId: null, candidates: attempt.candidates, attached: false };
  }
  if (!field.markGrabbed(attempt.toyId)) {
    return { toyId: null, candidates: attempt.candidates, attached: false };
  }
  const attached = claw.attachToy(attempt.toyId);
  if (!attached) {
    field.releaseGrabbed(attempt.toyId);
    return { toyId: null, candidates: attempt.candidates, attached: false };
  }
  return { ...attempt, attached: true };
}
