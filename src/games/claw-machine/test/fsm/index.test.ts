import { describe, expect, it } from 'vitest';

import {
  CLAW_PLAY_CYCLE_PHASES,
  ClawPhaseName,
  PhaseManager,
  clawPhaseTransitions,
  isAllowedClawTransition,
} from '../../src/fsm';

describe('fsm public exports', () => {
  it('re-exports PhaseManager types and claw transition API', () => {
    expect(PhaseManager).toBeTypeOf('function');
    expect(ClawPhaseName).toMatchObject({ booting: 'booting', idle: 'idle' });
    expect(clawPhaseTransitions).toBeDefined();
    expect(CLAW_PLAY_CYCLE_PHASES).toBeInstanceOf(Array);
    expect(isAllowedClawTransition(ClawPhaseName.idle, ClawPhaseName.descending)).toBe(true);
  });
});
