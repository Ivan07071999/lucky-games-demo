import { describe, expect, it } from 'vitest';

import { ClawPhaseName } from '../../src/fsm';
import { createBootingPhase } from '../../src/phases-flow/booting';
import { createClawHarness, freshAbortSignal } from './phase-flow-harness';

describe('createBootingPhase (harness)', () => {
  it('exposes the booting phase name', () => {
    const { claw } = createClawHarness();
    expect(createBootingPhase(claw).name).toBe(ClawPhaseName.booting);
  });

  it('renders once and transitions to idle', async () => {
    const { claw, render } = createClawHarness();
    const phase = createBootingPhase(claw);

    await expect(phase.enter(freshAbortSignal())).resolves.toBe(ClawPhaseName.idle);
    expect(render).toHaveBeenCalledOnce();
  });
});
