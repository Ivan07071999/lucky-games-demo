import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';
import { waitForPhase } from '../fsm/waitForPhase';
import type { GameStore } from '../stores/GameStore';

export function createGrabbingPhase(
  claw: ClawController,
  store: GameStore,
): Phase<typeof ClawPhaseName.grabbing, typeof ClawPhaseName.ascending> {
  return {
    name: ClawPhaseName.grabbing,
    enter: async (signal) => {
      claw.rig.setOpen(false);
      claw.render();
      await waitForPhase(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.grabbing, signal);
      if (!signal.aborted) {
        const result = claw.tryGrab();
        const failedTargetId = result.attached ? null : result.candidates[0];
        if (failedTargetId) await claw.animateFailedGrab(failedTargetId, signal);

        const toy = result.toyId ? claw.field.getToy(result.toyId) : undefined;
        store.setCarriedPrize(toy ? { id: toy.id, toyType: toy.kind } : null);
        claw.render();
      }
      return ClawPhaseName.ascending;
    },
  };
}
