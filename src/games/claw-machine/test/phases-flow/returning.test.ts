import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawPhaseName } from '../../src/fsm';
import { createReturningPhase } from '../../src/phases-flow/returning';
import { createClawHarness, freshAbortSignal } from './phase-flow-harness';

describe('createReturningPhase (harness)', () => {
  it('animates home, opens claw, and returns to idle', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const phase = createReturningPhase(claw);
    const signal = freshAbortSignal();

    await expect(phase.enter(signal)).resolves.toBe(ClawPhaseName.idle);

    expect(phase.name).toBe(ClawPhaseName.returning);
    expect(harness.animateTo).toHaveBeenCalledWith(
      CLAW_MACHINE_CONFIG.gameplay.clawHome,
      CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.returning,
      signal,
    );
    expect(harness.openClaw).toHaveBeenCalledOnce();
  });

  it('surfaces animateTo failures to the caller', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const boom = new Error('return path blocked');
    harness.animateTo.mockRejectedValue(boom);

    await expect(createReturningPhase(claw).enter(freshAbortSignal())).rejects.toBe(boom);
    expect(harness.openClaw).not.toHaveBeenCalled();
  });
});
