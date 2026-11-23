import { describe, expect, it } from 'vitest';

import { GameStore } from '../../src/stores';
import type { ClawPrize, DropRoundOutcome, DropRoundResult } from '../../src/stores';

describe('stores public exports', () => {
  it('re-exports GameStore from the barrel', () => {
    const store = new GameStore();
    expect(store).toBeInstanceOf(GameStore);
    expect(store.phase).toBe('booting');
  });

  it('allows prize and round result types through the barrel import', () => {
    const prize: ClawPrize = { id: 'barrel-1', toyType: 'gem' };
    const outcome: DropRoundOutcome = 'success';
    const round: DropRoundResult = { outcome, prize };

    const store = new GameStore();
    store.setCarriedPrize(prize);
    store.setLastRoundResult(round);

    expect(store.carriedPrize).toEqual(prize);
    expect(store.lastRoundResult).toEqual(round);
  });
});
