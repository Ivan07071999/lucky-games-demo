import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/claw-controller/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';

export function createAscendingPhase(
  claw: ClawController,
): Phase<typeof ClawPhaseName.ascending, typeof ClawPhaseName.delivering> {
  return {
    name: ClawPhaseName.ascending,
    enter: async (signal) => {
      const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
      await claw.animateTo(
        { z: gameplay.zRange.max },
        presentation.phaseDurationsMs.ascending,
        signal,
      );
      return ClawPhaseName.delivering;
    },
  };
}
