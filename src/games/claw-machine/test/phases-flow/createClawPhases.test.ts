import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName, clawPhaseTransitions } from '../../src/fsm';
import { createClawPhases } from '../../src/phases-flow/createClawPhases';
import { GameStore } from '../../src/stores/GameStore';
import { createClawHarness, createPrizeOutputHarness, sampleToy } from './phase-flow-harness';

describe('createClawPhases (harness)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function buildRegistry() {
    const harness = createClawHarness();
    const { claw } = harness;
    const { prizeOutput } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const updateHud = vi.fn();

    harness.prepareGrabDepth.mockReturnValue(40);
    harness.tryGrab.mockReturnValue({
      attached: true,
      toyId: sampleToy.id,
      candidates: [sampleToy.id],
    });
    harness.getToy.mockImplementation((id) => (id === sampleToy.id ? sampleToy : undefined));
    harness.releaseCarriedToy.mockReturnValue(sampleToy.id);
    harness.waitForToyOutcome.mockResolvedValue('delivered');
    harness.animateTo.mockResolvedValue(undefined);
    harness.moveToChute.mockResolvedValue(null);

    const phases = createClawPhases(claw, prizeOutput, store, events, updateHud);
    return { phases, harness, store, events, updateHud };
  }

  it('registers every claw phase with matching names', () => {
    const { phases } = buildRegistry();

    for (const name of Object.values(ClawPhaseName)) {
      expect(phases[name]).toBeDefined();
      expect(phases[name].name).toBe(name);
    }
  });

  it('wires dependencies through booting → idle → descending → grabbing', async () => {
    const { phases, harness, store, events, updateHud } = buildRegistry();
    store.setPhase(ClawPhaseName.idle);

    await expect(phases.booting.enter(new AbortController().signal)).resolves.toBe(
      ClawPhaseName.idle,
    );
    expect(harness.render).toHaveBeenCalled();

    const idleNext = phases.idle.enter(new AbortController().signal);
    events.emit('ui:dropRequested');
    await expect(idleNext).resolves.toBe(ClawPhaseName.descending);
    expect(updateHud).toHaveBeenCalled();

    const grabDepth = harness.prepareGrabDepth();
    await expect(phases.descending.enter(new AbortController().signal)).resolves.toBe(
      ClawPhaseName.grabbing,
    );
    expect(harness.animateTo).toHaveBeenCalledWith(
      { z: grabDepth },
      CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.descending,
      expect.any(AbortSignal),
    );

    const grabbing = phases.grabbing.enter(new AbortController().signal);
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.grabbing);
    await expect(grabbing).resolves.toBe(ClawPhaseName.ascending);
    expect(store.carriedPrize).toEqual({ id: sampleToy.id, toyType: sampleToy.kind });
  });

  it('exposes only valid outgoing transitions for each registered phase', () => {
    const { phases } = buildRegistry();

    for (const [from, allowed] of Object.entries(clawPhaseTransitions)) {
      const next = allowed[0] as ClawPhaseName;
      expect(phases[from as ClawPhaseName].enter).toEqual(expect.any(Function));
      expect(allowed).toContain(next);
      expect(phases[next]).toBeDefined();
    }
  });
});
