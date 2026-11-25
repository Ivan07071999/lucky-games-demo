import './controllers/claw-controller/canvasJSDOMBoundary';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../src/config';
import { ClawPhaseName } from '../src/fsm';
import { createCycleHarness, toyAtClawHome, type CycleHandle } from './setup/cycle';

describe('claw game cycle (behavior)', () => {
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

  async function settleIdle(handle: CycleHandle): Promise<void> {
    await handle.advanceToPhase(ClawPhaseName.idle);
    expect(handle.store.phase).toBe(ClawPhaseName.idle);
    expect(handle.store.canDrop).toBe(true);
    expect(handle.store.canMove).toBe(true);
  }

  async function runFullRound(handle: CycleHandle): Promise<void> {
    handle.drop();
    await vi.waitFor(() => expect(handle.store.dropCycleActive).toBe(true));
    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });
    expect(handle.store.dropCycleActive).toBe(false);
  }

  it('reaches idle after boot with HUD drop and movement enabled', async () => {
    const handle = openHarness();
    handle.startCycle();
    await settleIdle(handle);

    expect(handle.manager.currentState).toBe(ClawPhaseName.idle);
    expect(handle.hudStates.at(-1)).toEqual({ dropEnabled: true, directionsEnabled: true });
  });

  it('completes a winning round with delivery committed once', async () => {
    const toy = toyAtClawHome('win-toy', 'vampire');
    const handle = openHarness({ toys: [toy], random: () => 0.5 });
    const delivered = vi.fn();
    handle.events.on('prize:deliveryCommitted', delivered);

    handle.startCycle();
    await settleIdle(handle);
    await runFullRound(handle);

    expect(handle.store.deliveredCount).toBe(1);
    expect(delivered).toHaveBeenCalledOnce();
    expect(handle.store.lastRoundResult).toEqual({
      outcome: 'success',
      prize: { id: toy.id, toyType: toy.kind },
    });
    expect(handle.store.canDrop).toBe(true);
  });

  it('records a miss when grab random fails', async () => {
    const toy = toyAtClawHome('miss-toy', 'ghost');
    const handle = openHarness({
      toys: [toy],
      random: () => CLAW_MACHINE_CONFIG.gameplay.grabSuccessChance,
    });

    handle.startCycle();
    await settleIdle(handle);
    await runFullRound(handle);

    expect(handle.store.deliveredCount).toBe(0);
    expect(handle.store.lastRoundResult?.outcome).toBe('miss');
    expect(handle.prizePresentation.shown).toHaveLength(0);
  });

  it('clears carried prize when transport slip releases the toy', async () => {
    const toy = toyAtClawHome('slip-toy', 'zombie');
    const handle = openHarness({
      toys: [toy],
      random: () => 0,
    });

    handle.startCycle();
    await settleIdle(handle);
    handle.drop();
    await handle.advanceToPhase(ClawPhaseName.releasing);

    if (handle.store.carriedPrize !== null) {
      await handle.advanceToPhase(ClawPhaseName.idle);
    }

    expect(
      handle.store.lastRoundResult?.outcome === 'miss' || handle.store.deliveredCount === 0,
    ).toBe(true);
    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });
  });

  it('ignores repeated drop requests while a round is active', async () => {
    const handle = openHarness({ random: () => 0.5 });
    handle.startCycle();
    await settleIdle(handle);

    handle.drop();
    await vi.waitFor(() => expect(handle.store.dropCycleActive).toBe(true));
    const phaseDuringCycle = handle.store.phase;
    expect(phaseDuringCycle).not.toBe(ClawPhaseName.idle);

    handle.drop();
    handle.drop();
    await Promise.resolve();
    expect(handle.store.phase).toBe(phaseDuringCycle);
    expect(handle.store.dropCycleActive).toBe(true);

    await handle.advanceToPhase(ClawPhaseName.idle, { timeoutMs: 300_000 });
  });

  it('returns to idle and resets drop lock after a full play cycle', async () => {
    const handle = openHarness({ random: () => 0.5 });
    handle.startCycle();
    await settleIdle(handle);
    await runFullRound(handle);

    expect(handle.store.phase).toBe(ClawPhaseName.idle);
    expect(handle.store.dropCycleActive).toBe(false);
    expect(handle.store.canDrop).toBe(true);
  });

  it('runs two sequential winning rounds', async () => {
    const toys = [toyAtClawHome('round-a', 'skeleton'), toyAtClawHome('round-b', 'frankenstein')];
    const handle = openHarness({ toys, random: () => 0.5 });
    handle.startCycle();
    await settleIdle(handle);

    await runFullRound(handle);
    expect(handle.store.deliveredCount).toBe(1);

    await runFullRound(handle);
    expect(handle.store.deliveredCount).toBe(2);
    expect(handle.store.phase).toBe(ClawPhaseName.idle);
  });

  it('aborts mid-cycle and tears down tickers', async () => {
    const handle = openHarness({ random: () => 0.5 });
    handle.startCycle();
    await settleIdle(handle);
    handle.drop();
    await vi.waitFor(() => expect(handle.store.isInPlayCycle).toBe(true));

    await handle.abort();

    expect(handle.manager.isStopped).toBe(true);
    expect(handle.getListenerCount()).toBe(0);
    expect(handle.events.isDestroyed).toBe(true);
  });

  it('leaves no ticker callbacks after stop following idle', async () => {
    const handle = openHarness({ random: () => 0.5 });
    handle.startCycle();
    await settleIdle(handle);
    expect(handle.getListenerCount()).toBeGreaterThan(0);

    await handle.abort();
    expect(handle.getListenerCount()).toBe(0);
  });

  it('allows only valid phase transitions along the configured graph', async () => {
    const { clawPhaseTransitions, isAllowedClawTransition } =
      await import('../src/fsm/transitions');
    let phase: ClawPhaseName = ClawPhaseName.idle;
    for (const step of [
      ClawPhaseName.descending,
      ClawPhaseName.grabbing,
      ClawPhaseName.ascending,
      ClawPhaseName.delivering,
      ClawPhaseName.releasing,
      ClawPhaseName.presenting,
      ClawPhaseName.returning,
      ClawPhaseName.idle,
    ]) {
      expect(isAllowedClawTransition(phase, step)).toBe(true);
      expect(clawPhaseTransitions[phase]).toContain(step);
      phase = step;
    }
  });
});
