import './controllers/claw-controller/canvasJSDOMBoundary';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../src/config';
import type { ClawGameEvents } from '../src/events/GameEvents';
import { GameEmitter } from '../src/events/GameEmitter';
import { ClawPhaseName } from '../src/fsm';
import { createPresentingPhase } from '../src/phases-flow/presenting';
import { GameStore } from '../src/stores/GameStore';
import { createCycleHarness, cycleRandomWin, toyAtClawHome, type CycleHandle } from './setup/cycle';
import {
  createClawHarness,
  createPrizeOutputHarness,
  freshAbortSignal,
  sampleToy,
} from './phases-flow/phase-flow-harness';

describe('claw prize delivery (behavior)', () => {
  const active: CycleHandle[] = [];

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(async () => {
    for (const handle of active) {
      if (!handle.manager.isStopped) await handle.abort();
    }
    active.length = 0;
    vi.useRealTimers();
  });

  function openHarness(...args: Parameters<typeof createCycleHarness>): CycleHandle {
    const handle = createCycleHarness({
      ...args[0],
      driver: {
        advance: async (ms) => {
          await vi.advanceTimersByTimeAsync(ms);
          await Promise.resolve();
        },
      },
    });
    active.push(handle);
    return handle;
  }

  it('commits delivery exactly once per prize id', async () => {
    const store = new GameStore();
    const prize = { id: 'toy-once', toyType: 'vampire' as const };
    store.setCarriedPrize(prize);

    expect(store.commitPrizeDelivery(prize)).toBe(true);
    expect(store.commitPrizeDelivery(prize)).toBe(false);
    expect(store.deliveredCount).toBe(1);
    expect(store.deliveredPrizes).toEqual([prize]);
  });

  it('updates store score and clears carried prize when ids match', () => {
    const store = new GameStore();
    const prize = { id: 'ledger-toy', toyType: 'ghost' as const };
    store.setCarriedPrize(prize);

    expect(store.commitPrizeDelivery(prize)).toBe(true);
    expect(store.carriedPrize).toBeNull();
    expect(store.deliveredCount).toBe(1);
  });

  it('removes delivered toys from play after a successful cycle', async () => {
    const toy = toyAtClawHome('delivered-toy', 'skeleton');
    const handle = openHarness({ toys: [toy], random: cycleRandomWin() });
    handle.startCycle();
    await handle.advanceToPhase(ClawPhaseName.idle);
    handle.drop();
    await vi.waitFor(() => expect(handle.store.dropCycleActive).toBe(true));
    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });

    expect(handle.store.deliveredCount).toBe(1);
    expect(handle.claw.getToy(toy.id)?.state).toBe('delivered');
  });

  it('presents an empty outcome without hatch animation on miss', async () => {
    const { claw } = createClawHarness();
    const { prizeOutput, present } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    store.setLastRoundResult({ outcome: 'miss', prize: null });

    const pending = createPresentingPhase(claw, prizeOutput, store, events, vi.fn()).enter(
      freshAbortSignal(),
    );
    await vi.advanceTimersByTimeAsync(CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.presenting);
    await expect(pending).resolves.toBe(ClawPhaseName.returning);

    expect(present).not.toHaveBeenCalled();
    expect(store.deliveredCount).toBe(0);
  });

  it('drives hatch presentation progress through show, progress, and hide', async () => {
    const { createTickerHarness } = await import('./controllers/claw-controller/ticker-harness');
    const { PrizeController } = await import('../src/controllers/PrizeController');
    const { application, tick, callbacks } = createTickerHarness();
    const scene = {
      showPrize: vi.fn(),
      setPrizeProgress: vi.fn(),
      hidePrize: vi.fn(),
    };
    const controller = new PrizeController(application, scene);
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    const delivery = controller.present('frankenstein', new AbortController().signal);
    tick(duration / 2);
    expect(scene.showPrize).toHaveBeenCalledWith('frankenstein');
    expect(scene.setPrizeProgress).toHaveBeenCalled();

    tick(duration);
    await delivery;
    expect(scene.hidePrize).toHaveBeenCalledOnce();
    expect(callbacks.size).toBe(0);
  });

  it('delivers two consecutive prizes with independent presentation', async () => {
    const toys = [toyAtClawHome('prize-one', 'ghost'), toyAtClawHome('prize-two', 'vampire')];
    const handle = openHarness({
      toys,
      random: [cycleRandomWin(), cycleRandomWin()],
    });
    handle.startCycle();
    await handle.advanceToPhase(ClawPhaseName.idle);

    handle.drop();
    await vi.waitFor(() => expect(handle.store.dropCycleActive).toBe(true));
    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });
    expect(handle.store.deliveredCount).toBe(1);
    expect(handle.prizePresentation.shown).toContain('ghost');

    handle.drop();
    await vi.waitFor(() => expect(handle.store.dropCycleActive).toBe(true));
    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });
    expect(handle.store.deliveredCount).toBe(2);
    expect(handle.prizePresentation.shown).toContain('vampire');
  });

  it('emits round and delivery events once for a successful presentation', async () => {
    const harness = createClawHarness();
    const { claw } = harness;
    const { prizeOutput, present } = createPrizeOutputHarness();
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const prize = { id: sampleToy.id, toyType: sampleToy.kind };
    store.setLastRoundResult({ outcome: 'success', prize });
    harness.getToy.mockReturnValue(sampleToy);

    const deliveryCommitted = vi.fn();
    const roundPresented = vi.fn();
    events.on('prize:deliveryCommitted', deliveryCommitted);
    events.on('round:presented', roundPresented);

    await createPresentingPhase(claw, prizeOutput, store, events, vi.fn()).enter(
      freshAbortSignal(),
    );

    expect(present).toHaveBeenCalledWith(sampleToy.kind, expect.any(AbortSignal));
    expect(deliveryCommitted).toHaveBeenCalledOnce();
    expect(roundPresented).toHaveBeenCalledOnce();
  });
});
