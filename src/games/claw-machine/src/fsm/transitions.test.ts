import { describe, expect, it } from 'vitest';
import {
  ClawPhaseName,
  CLAW_PLAY_CYCLE_PHASES,
  clawPhaseTransitions,
  isAllowedClawTransition,
} from './transitions';

const FULL_HAPPY_PATH = [
  ClawPhaseName.booting,
  ClawPhaseName.idle,
  ...CLAW_PLAY_CYCLE_PHASES,
  ClawPhaseName.idle,
] as const;

describe('clawPhaseTransitions', () => {
  it('defines exactly one explicit edge per phase in the happy path', () => {
    for (let i = 0; i < FULL_HAPPY_PATH.length - 1; i += 1) {
      const from = FULL_HAPPY_PATH[i];
      const to = FULL_HAPPY_PATH[i + 1];
      expect(isAllowedClawTransition(from, to)).toBe(true);
      expect(clawPhaseTransitions[from]).toEqual([to]);
    }
  });

  it('rejects jumps across the graph', () => {
    expect(isAllowedClawTransition(ClawPhaseName.idle, ClawPhaseName.ascending)).toBe(false);
    expect(isAllowedClawTransition(ClawPhaseName.booting, ClawPhaseName.returning)).toBe(false);
    expect(isAllowedClawTransition(ClawPhaseName.grabbing, ClawPhaseName.idle)).toBe(false);
  });

  it('only allows a new drop from idle after returning', () => {
    expect(clawPhaseTransitions[ClawPhaseName.returning]).toEqual([ClawPhaseName.idle]);
    expect(clawPhaseTransitions[ClawPhaseName.idle]).toEqual([ClawPhaseName.descending]);
  });
});
