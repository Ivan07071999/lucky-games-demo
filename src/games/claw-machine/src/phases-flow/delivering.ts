import type { ClawController } from '../controllers/claw-controller/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';
import type { GameStore } from '../stores/GameStore';

export function createDeliveringPhase(
  claw: ClawController,
  store: GameStore,
): Phase<typeof ClawPhaseName.delivering, typeof ClawPhaseName.releasing> {
  return {
    name: ClawPhaseName.delivering,
    enter: async (signal) => {
      const slippedToyId = await claw.moveToChute(signal);
      if (slippedToyId) store.setCarriedPrize(null);
      return ClawPhaseName.releasing;
    },
  };
}
