import type { ClawController } from '../controllers/claw-controller/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';

export function createBootingPhase(
  claw: ClawController,
): Phase<typeof ClawPhaseName.booting, typeof ClawPhaseName.idle> {
  return {
    name: ClawPhaseName.booting,
    enter: async () => {
      claw.render();
      return ClawPhaseName.idle;
    },
  };
}
