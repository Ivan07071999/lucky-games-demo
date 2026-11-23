import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawPhaseName } from '../../src/fsm';
import { createGrabbingPhase } from '../../src/phases-flow/grabbing';
import { GameStore } from '../../src/stores/GameStore';
import { createClawHarness, freshAbortSignal, sampleToy } from './phase-flow-harness';

describe('createGrabbingPhase (harness)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('closes claw, stores carried prize on successful grab, and moves to ascending', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createGrabbingPhase(claw, store);

    harness.tryGrab.mockReturnValue({
      attached: true,
      toyId: sampleToy.id,
      candidates: [sampleToy.id],
    });
    harness.getToy.mockReturnValue(sampleToy);

    const signal = freshAbortSignal();
    const pending = phase.enter(signal);
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.grabbing);
    await expect(pending).resolves.toBe(ClawPhaseName.ascending);

    expect(harness.closeClaw).toHaveBeenCalledOnce();
    expect(harness.animateFailedGrab).not.toHaveBeenCalled();
    expect(store.carriedPrize).toEqual({ id: sampleToy.id, toyType: sampleToy.kind });
    expect(harness.render).toHaveBeenCalledOnce();
  });

  it('runs failed-grab animation and clears prize when grab misses with a candidate', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createGrabbingPhase(claw, store);
    const candidate = 'toy-miss';

    harness.tryGrab.mockReturnValue({
      attached: false,
      toyId: null,
      candidates: [candidate],
    });

    const signal = freshAbortSignal();
    const pending = phase.enter(signal);
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.grabbing);
    await expect(pending).resolves.toBe(ClawPhaseName.ascending);

    expect(harness.animateFailedGrab).toHaveBeenCalledWith(candidate, signal);
    expect(store.carriedPrize).toBeNull();
  });

  it('skips grab side-effects when aborted before the wait finishes', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const store = new GameStore();
    const phase = createGrabbingPhase(claw, store);
    const controller = new AbortController();

    const pending = phase.enter(controller.signal);
    controller.abort();
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.grabbing);
    await expect(pending).resolves.toBe(ClawPhaseName.ascending);

    expect(harness.tryGrab).not.toHaveBeenCalled();
    expect(store.carriedPrize).toBeNull();
    expect(harness.render).not.toHaveBeenCalled();
  });
});
