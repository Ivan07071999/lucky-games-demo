import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SlotApiError } from '../src/network/SlotApiError';
import { PhaseName } from '../src/fsm/transitions';
import { createNoWinRound, createWinRound } from './setup/slot-data';
import { type Round, startRound } from './setup/round';

let round: Round | undefined;

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
});

afterEach(async () => {
  await round?.stop();
  round = undefined;
  vi.useRealTimers();
});

describe('spin failures', () => {
  it('restores balance and returns to idle when the server rejects a spin', async () => {
    round = await startRound({
      scenario: 'error',
      transport: { hasPendingRound: false, pendingAction: null },
    });
    round.queueError(new SlotApiError('Spin rejected'));

    const creditBefore = round.store.balance.balanceCoins;
    round.requestSpin();
    await round.waitForPhase(PhaseName.idle);
    await vi.runAllTimersAsync();

    expect(round.store.balance.balanceCoins).toBe(creditBefore);
    expect(round.store.balance.displayBalanceCoins).toBe(creditBefore);
    expect(round.store.round.errorMessage).toBeTruthy();
    expect(round.store.round.stage).toBe('idle');
    expect(round.log.some((entry) => entry.startsWith('error:'))).toBe(true);
  });

  it('routes to recovery when a pending round remains after failure', async () => {
    round = await startRound({
      scenario: 'error',
      transport: { hasPendingRound: true, pendingAction: 'SPIN' },
    });
    const creditBefore = round.store.balance.balanceCoins;
    const totalBet = round.store.bet.totalBetCoins;
    const settledBalance = creditBefore - totalBet;

    round.queueError(new SlotApiError('Transport closed'));
    round.queueSpin(createNoWinRound(creditBefore));

    round.requestSpin();
    await round.waitForPhase(PhaseName.spinning);
    expect(round.store.balance.displayBalanceCoins).toBe(creditBefore - totalBet);
    expect(round.store.balance.balanceCoins).toBe(creditBefore);

    await round.waitForPhase(PhaseName.idle);
    await vi.runAllTimersAsync();

    expect(round.api.spin).toHaveBeenCalledTimes(1);
    expect(round.api.recoverPendingRound).toHaveBeenCalledTimes(1);
    expect(round.store.balance.balanceCoins).toBe(settledBalance);
    expect(round.store.balance.displayBalanceCoins).toBe(settledBalance);
    expect(round.store.round.stage).toBe('idle');
  });

  it('replays confirmed bet when landing fails after a successful response', async () => {
    round = await startRound({
      initialResults: [createWinRound(120)],
    });
    const originalLand = round.machine.land;
    round.machine.land = vi.fn(async (...args: Parameters<typeof originalLand>) => {
      await originalLand(...args);
      throw new Error('Landing failed');
    });

    const result = await round.playSpin();

    expect(result.totalWinCoins).toBe(120);
    expect(round.store.balance.balanceCoins).toBe(result.balance.afterWin);
    expect(round.log).toContain('setReels');
  });
});

describe('round abort', () => {
  it('ignores late spin completion after shutdown during an in-flight request', async () => {
    round = await startRound({ scenario: 'noWin' });
    const creditBefore = round.store.balance.balanceCoins;
    const totalBet = round.store.bet.totalBetCoins;
    let resolveLate!: (value: ReturnType<typeof createWinRound>) => void;
    let rejectInFlight!: (reason?: unknown) => void;
    const pending = new Promise<ReturnType<typeof createWinRound>>((resolve, reject) => {
      resolveLate = resolve;
      rejectInFlight = reject;
    });
    round.api.spin.mockImplementationOnce((_bet, signal) => {
      signal.addEventListener('abort', () => rejectInFlight(signal.reason), { once: true });
      return pending;
    });

    let roundCompleted = false;
    round.emitter.on('round:completed', () => {
      roundCompleted = true;
    });

    round.requestSpin();
    await round.waitForPhase(PhaseName.spinning);

    const balanceAtStop = round.store.balance.balanceCoins;
    const displayAtStop = round.store.balance.displayBalanceCoins;
    const logAtStop = round.log.length;

    await round.stop();

    resolveLate(createWinRound(5_000, creditBefore));
    await vi.runAllTimersAsync();

    expect(balanceAtStop).toBe(creditBefore);
    expect(displayAtStop).toBe(creditBefore - totalBet);
    expect(round.store.balance.balanceCoins).toBe(balanceAtStop);
    expect(round.store.balance.displayBalanceCoins).toBe(displayAtStop);
    expect(round.log.length).toBe(logAtStop);
    expect(roundCompleted).toBe(false);
  });
});

describe('cleanup', () => {
  it('finishes with idle round stage after a completed spin', async () => {
    round = await startRound({ scenario: 'win' });
    await round.playSpin();

    expect(round.store.round.stage).toBe('idle');
    expect(round.store.currentPhase).toBe(PhaseName.idle);
  });
});
