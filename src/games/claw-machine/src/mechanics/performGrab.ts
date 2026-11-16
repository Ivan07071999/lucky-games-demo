import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../config';
import type { ClawRig } from './ClawRig';
import type { Toy, ToyField } from './ToyField';
import { resolvePickupTarget, type PickupAttemptResult } from './pickupRules';

export interface PerformGrabResult extends PickupAttemptResult {
  readonly attached: boolean;
}

/**
 * Атомарный детерминированный захват: выбор цели → grab в поле → крепление к клешне.
 */
export function performDeterministicGrab(
  claw: ClawRig,
  field: ToyField,
  gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay,
  canPick: (toy: Toy) => boolean = () => true,
): PerformGrabResult {
  const available = field.toysAvailableForPickup().filter(canPick);
  const attempt = resolvePickupTarget(claw, available, gameplay);
  if (!attempt.toyId) {
    return { ...attempt, attached: false };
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
