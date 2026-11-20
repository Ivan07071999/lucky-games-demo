import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/claw-controller/ClawController';
import type { PrizeController } from '../controllers/PrizeController';
import type { ClawGameEvents } from '../events/GameEvents';
import type { GameEmitter } from '../events/GameEmitter';
import { ClawPhaseName, type Phase } from '../fsm';
import { waitForPhase } from '../fsm/waitForPhase';
import type { GameStore } from '../stores/GameStore';

export function createPresentingPhase(
  claw: ClawController,
  prizeOutput: PrizeController,
  store: GameStore,
  events: GameEmitter<ClawGameEvents>,
  updateHud: () => void,
): Phase<typeof ClawPhaseName.presenting, typeof ClawPhaseName.returning> {
  return {
    name: ClawPhaseName.presenting,
    enter: async (signal) => {
      updateHud();
      const result = store.lastRoundResult;
      const toy = result?.prize ? claw.getToy(result.prize.id) : undefined;
      if (toy) {
        await prizeOutput.present(toy.kind, signal);
        if (!signal.aborted && result?.prize && store.commitPrizeDelivery(result.prize)) {
          events.emit('prize:deliveryCommitted', { prize: result.prize });
          updateHud();
        }
      } else {
        await waitForPhase(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.presenting, signal);
      }
      if (!signal.aborted && result) {
        events.emit('round:presented', result);
      }
      return ClawPhaseName.returning;
    },
  };
}
