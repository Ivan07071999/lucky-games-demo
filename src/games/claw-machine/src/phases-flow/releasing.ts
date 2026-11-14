import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';
import { waitForPhase } from '../fsm/waitForPhase';
import type { GameStore } from '../stores/GameStore';

export function createReleasingPhase(
  claw: ClawController,
  store: GameStore,
  updateHud: () => void,
): Phase<typeof ClawPhaseName.releasing, typeof ClawPhaseName.presenting> {
  return {
    name: ClawPhaseName.releasing,
    enter: async (signal) => {
      await waitForPhase(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.releasing, signal);
      if (signal.aborted) return ClawPhaseName.presenting;

      const toyId = claw.rig.detachCarriedToy();
      const toy = toyId ? claw.field.getToy(toyId) : undefined;
      if (toyId) claw.field.deliver(toyId);
      const prize = toy ? { id: toy.id, toyType: toy.kind } : null;
      store.setLastRoundResult({ outcome: prize ? 'success' : 'miss', prize });
      claw.render();
      updateHud();
      return ClawPhaseName.presenting;
    },
  };
}
