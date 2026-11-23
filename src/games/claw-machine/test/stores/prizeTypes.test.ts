import { describe, expect, it } from 'vitest';

import { GameStore } from '../../src/stores/GameStore';
import type { ClawPrize, DropRoundOutcome, DropRoundResult } from '../../src/stores/prizeTypes';

const outcomes: DropRoundOutcome[] = ['success', 'miss'];

describe('prizeTypes shapes', () => {
  it('accepts claw prizes with readonly-compatible fields', () => {
    const prize: ClawPrize = { id: 'shape-1', toyType: 'star' };
    const store = new GameStore();

    store.setCarriedPrize(prize);
    expect(store.carriedPrize).toEqual(prize);
  });

  it('stores success and miss round results with optional prize payload', () => {
    const store = new GameStore();
    const prize: ClawPrize = { id: 'shape-2', toyType: 'cube' };

    const results: DropRoundResult[] = [
      { outcome: 'success', prize },
      { outcome: 'miss', prize: null },
    ];

    for (const outcome of outcomes) {
      expect(results.some((r) => r.outcome === outcome)).toBe(true);
    }

    store.setLastRoundResult(results[0]);
    expect(store.lastRoundResult).toEqual(results[0]);

    store.setLastRoundResult(results[1]);
    expect(store.lastRoundResult?.prize).toBeNull();
  });
});
