import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';

export function createDeliveringPhase(
  claw: ClawController,
): Phase<typeof ClawPhaseName.delivering, typeof ClawPhaseName.releasing> {
  return {
    name: ClawPhaseName.delivering,
    enter: async (signal) => {
      const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
      await claw.animateTo(
        { x: gameplay.chute.x + gameplay.chute.width / 2, y: gameplay.chute.y },
        presentation.phaseDurationsMs.delivering,
        signal,
      );
      return ClawPhaseName.releasing;
    },
  };
}
