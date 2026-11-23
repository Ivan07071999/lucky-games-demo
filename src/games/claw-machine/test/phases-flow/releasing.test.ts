import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawPhaseName } from '../../src/fsm';
import { createReleasingPhase } from '../../src/phases-flow/releasing';
import { GameStore } from '../../src/stores/GameStore';
import { createClawHarness, freshAbortSignal, sampleToy } from './phase-flow-harness';

describe('createReleasingPhase (harness)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('records success when toy is delivered to the chute', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const updateHud = vi.fn();
    const phase = createReleasingPhase(claw, store, updateHud);

    harness.releaseCarriedToy.mockReturnValue(sampleToy.id);
    harness.getToy.mockReturnValue(sampleToy);
    harness.waitForToyOutcome.mockResolvedValue('delivered');

    const signal = freshAbortSignal();
    const pending = phase.enter(signal);
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.releasing);
    await expect(pending).resolves.toBe(ClawPhaseName.presenting);

    expect(store.lastRoundResult).toEqual({
      outcome: 'success',
      prize: { id: sampleToy.id, toyType: sampleToy.kind },
    });
    expect(harness.render).toHaveBeenCalledOnce();
    expect(updateHud).toHaveBeenCalledOnce();
  });

  it('records miss when release yields no delivered prize', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createReleasingPhase(claw, store, vi.fn());

    harness.releaseCarriedToy.mockReturnValue(sampleToy.id);
    harness.getToy.mockReturnValue(sampleToy);
    harness.waitForToyOutcome.mockResolvedValue('settled');

    const pending = phase.enter(freshAbortSignal());
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.releasing);
    await expect(pending).resolves.toBe(ClawPhaseName.presenting);

    expect(store.lastRoundResult).toEqual({ outcome: 'miss', prize: null });
    expect(store.carriedPrize).toBeNull();
  });

  it('short-circuits to presenting when aborted after the release wait', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createReleasingPhase(claw, store, vi.fn());
    const controller = new AbortController();

    harness.releaseCarriedToy.mockReturnValue(sampleToy.id);
    harness.getToy.mockReturnValue(sampleToy);
    harness.waitForToyOutcome.mockImplementation(async () => {
      controller.abort();
      return 'delivered';
    });

    const pending = phase.enter(controller.signal);
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.releasing);
    await expect(pending).resolves.toBe(ClawPhaseName.presenting);

    expect(store.lastRoundResult).toBeNull();
    expect(harness.render).not.toHaveBeenCalled();
  });

  it('returns presenting immediately when signal is already aborted before release work', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createReleasingPhase(claw, store, vi.fn());

    const pending = phase.enter(AbortSignal.abort('stopped'));
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.releasing);
    await expect(pending).resolves.toBe(ClawPhaseName.presenting);

    expect(harness.releaseCarriedToy).not.toHaveBeenCalled();
    expect(store.lastRoundResult).toBeNull();
  });
});
