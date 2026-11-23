import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawPhaseName } from '../../src/fsm';
import { createAscendingPhase } from '../../src/phases-flow/ascending';
import { createClawHarness, freshAbortSignal } from './phase-flow-harness';

describe('createAscendingPhase (harness)', () => {
  it('raises claw to max Z and transitions to delivering', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const phase = createAscendingPhase(claw);
    const signal = freshAbortSignal();

    await expect(phase.enter(signal)).resolves.toBe(ClawPhaseName.delivering);

    expect(phase.name).toBe(ClawPhaseName.ascending);
    expect(harness.animateTo).toHaveBeenCalledWith(
      { z: CLAW_MACHINE_CONFIG.gameplay.zRange.max },
      CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.ascending,
      signal,
    );
  });

  it('forwards animateTo rejections', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const boom = new Error('ascend failed');
    harness.animateTo.mockRejectedValue(boom);

    await expect(createAscendingPhase(claw).enter(freshAbortSignal())).rejects.toBe(boom);
  });
});
