import { autorun, reaction } from 'mobx';
import { describe, expect, it } from 'vitest';

import { CLAW_PLAY_CYCLE_PHASES, ClawPhaseName } from '../../src/fsm';
import { GameStore } from '../../src/stores/GameStore';
import type { ClawPrize, DropRoundResult } from '../../src/stores/prizeTypes';

const prizeA: ClawPrize = { id: 'toy-a', toyType: 'bear' };
const prizeB: ClawPrize = { id: 'toy-b', toyType: 'duck' };

describe('GameStore (harness)', () => {
  it('starts in booting with movement and drop disabled', () => {
    const store = new GameStore();

    expect(store.phase).toBe(ClawPhaseName.booting);
    expect(store.dropCycleActive).toBe(false);
    expect(store.carriedPrize).toBeNull();
    expect(store.lastRoundResult).toBeNull();
    expect(store.deliveredCount).toBe(0);
    expect(store.canMove).toBe(false);
    expect(store.canDrop).toBe(false);
    expect(store.isInPlayCycle).toBe(false);
  });

  it('reports play-cycle membership only for active cycle phases', () => {
    const store = new GameStore();

    store.setPhase(ClawPhaseName.booting);
    expect(store.isInPlayCycle).toBe(false);

    store.setPhase(ClawPhaseName.idle);
    expect(store.isInPlayCycle).toBe(false);

    for (const phase of CLAW_PLAY_CYCLE_PHASES) {
      store.setPhase(phase);
      expect(store.isInPlayCycle).toBe(true);
    }

    store.setPhase(null);
    expect(store.isInPlayCycle).toBe(false);
    expect(store.canMove).toBe(false);
    expect(store.canDrop).toBe(false);
  });

  it('rejects drop cycle start outside idle', () => {
    const store = new GameStore();

    expect(store.tryBeginDropCycle()).toBe(false);
    expect(store.dropCycleActive).toBe(false);

    store.setPhase(ClawPhaseName.descending);
    expect(store.tryBeginDropCycle()).toBe(false);
  });

  it('clears drop lock when returning to idle via setPhase', () => {
    const store = new GameStore();
    store.setPhase(ClawPhaseName.idle);
    store.tryBeginDropCycle();

    expect(store.dropCycleActive).toBe(true);

    store.setPhase(ClawPhaseName.idle);

    expect(store.dropCycleActive).toBe(false);
    expect(store.canDrop).toBe(true);
  });

  it('clears last round result when a new drop cycle begins', () => {
    const store = new GameStore();
    const result: DropRoundResult = { outcome: 'miss', prize: null };

    store.setPhase(ClawPhaseName.idle);
    store.setLastRoundResult(result);
    expect(store.lastRoundResult).toEqual(result);

    expect(store.tryBeginDropCycle()).toBe(true);
    expect(store.lastRoundResult).toBeNull();
  });

  it('tracks carried prize and last round result independently', () => {
    const store = new GameStore();
    const success: DropRoundResult = { outcome: 'success', prize: prizeA };

    store.setCarriedPrize(prizeA);
    expect(store.carriedPrize).toEqual(prizeA);

    store.setLastRoundResult(success);
    expect(store.lastRoundResult).toEqual(success);

    store.setCarriedPrize(null);
    expect(store.carriedPrize).toBeNull();
    expect(store.lastRoundResult).toEqual(success);
  });

  it('clears carried prize on delivery only when ids match', () => {
    const store = new GameStore();
    store.setCarriedPrize(prizeA);

    expect(store.commitPrizeDelivery(prizeB)).toBe(true);
    expect(store.carriedPrize).toEqual(prizeA);
    expect(store.deliveredCount).toBe(1);

    expect(store.commitPrizeDelivery(prizeA)).toBe(true);
    expect(store.carriedPrize).toBeNull();
    expect(store.deliveredCount).toBe(2);
  });

  it('resets session state beyond the drop lock and ledger', () => {
    const store = new GameStore();
    store.setPhase(ClawPhaseName.idle);
    store.setCarriedPrize(prizeA);
    store.setLastRoundResult({ outcome: 'success', prize: prizeA });
    store.tryBeginDropCycle();

    store.resetSession();

    expect(store.dropCycleActive).toBe(false);
    expect(store.carriedPrize).toBeNull();
    expect(store.lastRoundResult).toBeNull();
    expect(store.deliveredPrizes).toEqual([]);
  });

  it('notifies MobX observers when phase and delivery count change', () => {
    const store = new GameStore();
    const observedPhases: (typeof store.phase)[] = [];
    const observedCounts: number[] = [];

    const stopPhase = reaction(
      () => store.phase,
      (phase) => observedPhases.push(phase),
    );
    const stopCount = autorun(() => observedCounts.push(store.deliveredCount));

    store.setPhase(ClawPhaseName.idle);
    store.commitPrizeDelivery(prizeA);

    stopPhase();
    stopCount();

    expect(observedPhases).toEqual([ClawPhaseName.idle]);
    expect(observedCounts.at(-1)).toBe(1);
  });
});
