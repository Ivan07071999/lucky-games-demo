import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName } from '../../src/fsm';
import { createPresentingPhase } from '../../src/phases-flow/presenting';
import { GameStore } from '../../src/stores/GameStore';
import {
  createClawHarness,
  createPrizeOutputHarness,
  freshAbortSignal,
  sampleToy,
} from './phase-flow-harness';

describe('createPresentingPhase (harness)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('presents prize, commits delivery, and emits round events on success', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const { prizeOutput, present } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const updateHud = vi.fn();
    const prize = { id: sampleToy.id, toyType: sampleToy.kind };
    store.setLastRoundResult({ outcome: 'success', prize });
    harness.getToy.mockReturnValue(sampleToy);

    const roundPresented = vi.fn();
    const deliveryCommitted = vi.fn();
    events.on('round:presented', roundPresented);
    events.on('prize:deliveryCommitted', deliveryCommitted);

    const phase = createPresentingPhase(claw, prizeOutput, store, events, updateHud);
    const signal = freshAbortSignal();

    await expect(phase.enter(signal)).resolves.toBe(ClawPhaseName.returning);

    expect(updateHud).toHaveBeenCalledTimes(2);
    expect(present).toHaveBeenCalledWith(sampleToy.kind, signal);
    expect(store.deliveredCount).toBe(1);
    expect(deliveryCommitted).toHaveBeenCalledWith({ prize });
    expect(roundPresented).toHaveBeenCalledWith({ outcome: 'success', prize });
  });

  it('waits for presenting duration and emits miss round when there is no prize', async () => {
    const { claw } = createClawHarness();
    const { prizeOutput, present } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    store.setLastRoundResult({ outcome: 'miss', prize: null });

    const roundPresented = vi.fn();
    events.on('round:presented', roundPresented);

    const pending = createPresentingPhase(claw, prizeOutput, store, events, vi.fn()).enter(
      freshAbortSignal(),
    );
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.presenting);
    await expect(pending).resolves.toBe(ClawPhaseName.returning);

    expect(present).not.toHaveBeenCalled();
    expect(roundPresented).toHaveBeenCalledWith({ outcome: 'miss', prize: null });
  });

  it('skips commit and round emit when aborted mid-presentation', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const { prizeOutput, present } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const prize = { id: sampleToy.id, toyType: sampleToy.kind };
    store.setLastRoundResult({ outcome: 'success', prize });
    harness.getToy.mockReturnValue(sampleToy);

    const controller = new AbortController();
    present.mockImplementation(async () => {
      controller.abort();
    });

    const roundPresented = vi.fn();
    events.on('round:presented', roundPresented);

    await expect(
      createPresentingPhase(claw, prizeOutput, store, events, vi.fn()).enter(controller.signal),
    ).resolves.toBe(ClawPhaseName.returning);

    expect(store.deliveredCount).toBe(0);
    expect(roundPresented).not.toHaveBeenCalled();
  });
});
