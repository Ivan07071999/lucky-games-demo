import { describe, expect, it } from 'vitest';

import {
  ClawPhaseName,
  CLAW_PLAY_CYCLE_PHASES,
  clawPhaseTransitions,
  isAllowedClawTransition,
} from '../../src/fsm/transitions';

describe('claw phase graph (harness)', () => {
  it('lists play-cycle phases in execution order without booting or idle', () => {
    expect(CLAW_PLAY_CYCLE_PHASES).toEqual([
      ClawPhaseName.descending,
      ClawPhaseName.grabbing,
      ClawPhaseName.ascending,
      ClawPhaseName.delivering,
      ClawPhaseName.releasing,
      ClawPhaseName.presenting,
      ClawPhaseName.returning,
    ]);
  });

  it('defines exactly one outgoing edge for every claw phase', () => {
    const names = Object.values(ClawPhaseName);
    expect(names).toHaveLength(9);
    for (const name of names) {
      expect(clawPhaseTransitions[name]).toHaveLength(1);
    }
  });

  it('rejects self-transitions and unknown targets', () => {
    for (const from of Object.values(ClawPhaseName)) {
      expect(isAllowedClawTransition(from, from)).toBe(false);
    }
    expect(isAllowedClawTransition(ClawPhaseName.idle, ClawPhaseName.booting)).toBe(false);
  });

  it('allows idle again after a full play cycle via returning', () => {
    let phase: ClawPhaseName = ClawPhaseName.idle;
    for (const next of CLAW_PLAY_CYCLE_PHASES) {
      expect(isAllowedClawTransition(phase, next)).toBe(true);
      phase = next;
    }
    expect(isAllowedClawTransition(ClawPhaseName.returning, ClawPhaseName.idle)).toBe(true);
  });
});
