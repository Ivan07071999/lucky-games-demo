import { describe, expect, it } from 'vitest';

import { ClawPhaseName } from '../../src/fsm';
import { createDeliveringPhase } from '../../src/phases-flow/delivering';
import { GameStore } from '../../src/stores/GameStore';
import { createClawHarness, freshAbortSignal } from './phase-flow-harness';

describe('createDeliveringPhase (harness)', () => {
  it('moves to chute without clearing prize when transport stays stable', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    store.setCarriedPrize({ id: 'toy-keep', toyType: 'duck' });
    const phase = createDeliveringPhase(claw, store);
    const signal = freshAbortSignal();

    harness.moveToChute.mockResolvedValue(null);

    await expect(phase.enter(signal)).resolves.toBe(ClawPhaseName.releasing);

    expect(harness.moveToChute).toHaveBeenCalledWith(signal);
    expect(store.carriedPrize).toEqual({ id: 'toy-keep', toyType: 'duck' });
  });

  it('clears carried prize when a toy slips during transport', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    store.setCarriedPrize({ id: 'toy-slip', toyType: 'ghost' });
    const phase = createDeliveringPhase(claw, store);
    const slippedId = 'toy-slip';

    harness.moveToChute.mockResolvedValue(slippedId);

    await expect(phase.enter(freshAbortSignal())).resolves.toBe(ClawPhaseName.releasing);

    expect(store.carriedPrize).toBeNull();
  });

  it('propagates moveToChute failures', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const boom = new Error('chute path blocked');
    harness.moveToChute.mockRejectedValue(boom);

    await expect(
      createDeliveringPhase(claw, new GameStore()).enter(freshAbortSignal()),
    ).rejects.toBe(boom);
  });
});
