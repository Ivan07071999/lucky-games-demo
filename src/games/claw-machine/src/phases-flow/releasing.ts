import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/claw-controller/ClawController';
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

      const toyId = claw.releaseCarriedToy();
      const toy = toyId ? claw.getToy(toyId) : undefined;
      const outcome = toyId ? await claw.waitForToyOutcome(toyId, signal) : 'settled';
      if (signal.aborted) return ClawPhaseName.presenting;

      const prize = outcome === 'delivered' && toy ? { id: toy.id, toyType: toy.kind } : null;
      if (!prize) store.setCarriedPrize(null);
      store.setLastRoundResult({ outcome: prize ? 'success' : 'miss', prize });
      claw.render();
      updateHud();
      return ClawPhaseName.presenting;
    },
  };
}
