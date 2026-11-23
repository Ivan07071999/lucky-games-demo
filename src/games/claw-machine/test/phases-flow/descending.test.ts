import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawPhaseName } from '../../src/fsm';
import { createDescendingPhase } from '../../src/phases-flow/descending';
import { createClawHarness, freshAbortSignal } from './phase-flow-harness';

describe('createDescendingPhase (harness)', () => {
  it('animates to grab depth and transitions to grabbing', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const updateHud = vi.fn();
    const phase = createDescendingPhase(claw, updateHud);
    const depth = 77;
    harness.prepareGrabDepth.mockReturnValue(depth);

    const signal = freshAbortSignal();
    await expect(phase.enter(signal)).resolves.toBe(ClawPhaseName.grabbing);

    expect(phase.name).toBe(ClawPhaseName.descending);
    expect(updateHud).toHaveBeenCalledOnce();
    expect(harness.animateTo).toHaveBeenCalledWith(
      { z: depth },
      CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.descending,
      signal,
    );
  });

  it('propagates errors from animateTo', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const boom = new Error('descend failed');
    harness.animateTo.mockRejectedValue(boom);

    await expect(createDescendingPhase(claw, vi.fn()).enter(freshAbortSignal())).rejects.toBe(boom);
  });
});
