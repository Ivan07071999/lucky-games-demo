import { describe, expect, it } from 'vitest';

import { ClawPhaseName } from '../../src/fsm';
import { GameStore } from '../../src/stores/GameStore';
import type { ClawPrize } from '../../src/stores/prizeTypes';

const prize = { id: 'toy-1', toyType: 'bear' } as const;

describe('GameStore', () => {
  it('allows drop only in idle and blocks a second request during the cycle', () => {
    const store = new GameStore();
    store.setPhase(ClawPhaseName.idle);

    expect(store.tryBeginDropCycle()).toBe(true);
    expect(store.tryBeginDropCycle()).toBe(false);
    expect(store.canDrop).toBe(false);
    expect(store.canMove).toBe(false);

    store.setPhase(ClawPhaseName.descending);
    expect(store.canMove).toBe(false);

    store.setPhase(ClawPhaseName.idle);

    expect(store.canMove).toBe(true);
    expect(store.canDrop).toBe(true);
    expect(store.tryBeginDropCycle()).toBe(true);
  });

  it('counts each delivered prize once', () => {
    const store = new GameStore();
    store.setCarriedPrize(prize);

    expect(store.commitPrizeDelivery(prize)).toBe(true);
    expect(store.deliveredCount).toBe(1);
    expect(store.carriedPrize).toBeNull();

    expect(store.commitPrizeDelivery(prize)).toBe(false);
    expect(store.deliveredCount).toBe(1);
  });

  it('exposes a snapshot of delivered prizes that cannot mutate the ledger', () => {
    const store = new GameStore();
    const rogue = { id: 'toy-2', toyType: 'duck' };

    store.commitPrizeDelivery(prize);
    const snapshot = store.deliveredPrizes;

    (snapshot as ClawPrize[]).push(rogue);
    expect(store.deliveredCount).toBe(1);
    expect(store.commitPrizeDelivery(rogue)).toBe(true);
    expect(store.deliveredCount).toBe(2);
  });

  it('clears drop lock and prizes on resetSession', () => {
    const store = new GameStore();
    store.setPhase(ClawPhaseName.idle);
    store.tryBeginDropCycle();
    store.commitPrizeDelivery(prize);

    store.resetSession();

    expect(store.phase).toBe(ClawPhaseName.booting);
    expect(store.deliveredCount).toBe(0);
    expect(store.canDrop).toBe(false);
  });
});
