import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawController } from '../controllers/ClawController';
import { ClawPhaseName, type Phase } from '../fsm';

export function createReturningPhase(
  claw: ClawController,
): Phase<typeof ClawPhaseName.returning, typeof ClawPhaseName.idle> {
  return {
    name: ClawPhaseName.returning,
    enter: async (signal) => {
      const { gameplay, presentation } = CLAW_MACHINE_CONFIG;
      await claw.animateTo(
        { ...gameplay.clawHome, z: gameplay.zRange.max },
        presentation.phaseDurationsMs.returning,
        signal,
      );
      claw.rig.setOpen(true);
      claw.render();
      return ClawPhaseName.idle;
    },
  };
}
