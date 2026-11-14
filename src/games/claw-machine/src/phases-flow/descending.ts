import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';

export function createDescendingPhase(
  claw: ClawController,
  updateHud: () => void,
): Phase<typeof ClawPhaseName.descending, typeof ClawPhaseName.grabbing> {
  return {
    name: ClawPhaseName.descending,
    enter: async (signal) => {
      updateHud();
      const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
      await claw.animateTo(
        { z: gameplay.grabDepthZ },
        presentation.phaseDurationsMs.descending,
        signal,
      );
      return ClawPhaseName.grabbing;
    },
  };
}
