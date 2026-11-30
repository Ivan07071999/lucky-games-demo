import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PhaseName } from '../src/fsm/transitions';
import {
  createCascadeRound,
  createFreeSpinRound,
  createFreeSpinsTriggerRound,
  createNoWinRound,
  createWinRound,
  DEFAULT_BET,
  DEFAULT_LEVEL,
  INITIAL_BALANCE,
} from './setup/slot-data';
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

describe('base spin round', () => {
  it('settles a winning round through result phase back to idle', async () => {
    round = await startRound({ scenario: 'win' });
    const balanceBefore = round.store.balance.balanceCoins;
    const totalBet = round.store.bet.totalBetCoins;

    const result = await round.playSpin();

    expect(round.store.currentPhase).toBe(PhaseName.idle);
    expect(round.store.round.stage).toBe('idle');
    expect(round.store.balance.balanceCoins).toBe(result.balance.afterWin);
    expect(result.totalWinCoins).toBeGreaterThan(0);
    expect(round.store.balance.displayBalanceCoins).toBe(result.balance.afterWin);
    expect(round.log).toEqual(expect.arrayContaining(['spin', 'land', 'showWinLines']));
    expect(round.store.canSpin).toBe(true);
    expect(balanceBefore - totalBet + result.totalWinCoins).toBe(result.balance.afterWin);
  });

  it('lands reels on the server grid', async () => {
    round = await startRound({
      initialResults: [createWinRound(80)],
    });

    const result = await round.playSpin();

    expect(round.machine.readGrid()).toEqual(result.reels);
  });

  it('skips win line presentation on a no-win round', async () => {
    round = await startRound({ scenario: 'noWin' });

    const result = await round.playSpin();

    expect(result.totalWinCoins).toBe(0);
    expect(round.log).not.toContain('showWinLines');
    expect(round.store.balance.balanceCoins).toBe(result.balance.afterWin);
  });

  it('deducts bet before server response and settles to server balance', async () => {
    round = await startRound({ scenario: 'noWin' });
    const balanceBefore = round.store.balance.balanceCoins;
    let resolveResult!: (value: ReturnType<typeof createNoWinRound>) => void;
    const pending = new Promise<ReturnType<typeof createNoWinRound>>((resolve) => {
      resolveResult = resolve;
    });
    round.api.spin.mockImplementationOnce(() => pending);

    round.requestSpin();
    await round.waitForPhase(PhaseName.spinning);

    expect(round.store.balance.displayBalanceCoins).toBe(
      balanceBefore - round.store.bet.totalBetCoins,
    );

    resolveResult(createNoWinRound(balanceBefore));
    const result = await round.emitter.waitFor('round:completed', { timeoutMs: 30_000 });
    await vi.runAllTimersAsync();

    expect(result.bet.bet).toBe(DEFAULT_BET);
    expect(result.bet.level).toBe(DEFAULT_LEVEL);
    expect(round.store.balance.balanceCoins).toBe(result.balance.afterWin);
  });
});

describe('quick stop', () => {
  it('slams landing when quick stop is requested before landing completes', async () => {
    const harness = await startRound({ initialResults: [createWinRound(120)] });
    round = harness;
    let resolveResult!: (value: ReturnType<typeof createWinRound>) => void;
    let resolveLanding!: () => void;
    const pending = new Promise<ReturnType<typeof createWinRound>>((resolve) => {
      resolveResult = resolve;
    });
    const landing = new Promise<void>((resolve) => {
      resolveLanding = resolve;
    });
    harness.api.spin.mockImplementationOnce(() => pending);
    const originalLand = harness.machine.land;
    harness.machine.land = vi.fn((...args: Parameters<typeof originalLand>) => {
      const landed = originalLand(...args);
      return Promise.all([landed, landing]).then(() => undefined);
    });

    harness.requestSpin();
    await harness.waitForPhase(PhaseName.spinning);
    resolveResult(createWinRound(120, harness.store.balance.balanceCoins));
    await vi.waitFor(() => expect(harness.store.round.stage).toBe('landing'));
    harness.emitter.emit('ui:quickStopRequested');
    resolveLanding();
    const result = await harness.emitter.waitFor('round:completed', { timeoutMs: 30_000 });
    await vi.runAllTimersAsync();

    expect(harness.store.round.quickStopRequested).toBe(false);
    expect(harness.log).toEqual(expect.arrayContaining(['slam', 'land']));
    expect(harness.machine.readGrid()).toEqual(result.reels);
  });
});

describe('cascade spin mode', () => {
  it('plays cascade steps and finishes on the final grid', async () => {
    round = await startRound({
      initialResults: [createCascadeRound()],
    });
    round.store.selectSpinMode('CASCADE');

    const result = await round.playSpin();

    expect(round.log).toEqual(expect.arrayContaining(['startCascade', 'cascade']));
    expect(round.machine.readGrid()).toEqual(result.reels);
    expect(result.cascade?.steps.length).toBeGreaterThan(1);
  });
});

describe('free spins', () => {
  it('triggers free spins from a paid spin and exposes bonus session state', async () => {
    round = await startRound({
      initialResults: [createFreeSpinsTriggerRound()],
    });

    const trigger = await round.playSpin();

    expect(trigger.features.freeSpins.triggered).toBe(true);
    expect(round.store.session.isFreeSpin).toBe(true);
    expect(round.store.session.freeSpins.remaining).toBe(8);
    expect(round.log).toContain('showFreeSpinsTrigger');
  });

  it('plays intro, free spins via api.freeSpin, and outro back to idle', async () => {
    const creditBefore = INITIAL_BALANCE;
    const afterTrigger = creditBefore - DEFAULT_BET * DEFAULT_LEVEL;
    const afterFirstFreeSpin = afterTrigger - DEFAULT_BET * DEFAULT_LEVEL + 30;
    const afterLastFreeSpin = afterFirstFreeSpin - DEFAULT_BET * DEFAULT_LEVEL + 50;

    round = await startRound({
      initialResults: [
        createFreeSpinsTriggerRound(creditBefore),
        createFreeSpinRound(8, 30, afterTrigger),
        createFreeSpinRound(1, 50, afterFirstFreeSpin),
      ],
    });

    await round.playSpin();

    expect(round.api.spin).toHaveBeenCalledTimes(1);
    await round.waitForPhase(PhaseName.idle);
    await vi.runAllTimersAsync();

    expect(round.log).toEqual(
      expect.arrayContaining(['themeEnter', 'themeLeave', 'showFreeSpinsTrigger']),
    );
    expect(round.api.freeSpin).toHaveBeenCalledTimes(2);
    expect(round.store.session.isFreeSpin).toBe(false);
    expect(round.store.session.nextAction).toBe('SPIN');
    expect(round.store.balance.balanceCoins).toBe(afterLastFreeSpin);
    expect(round.store.balance.displayBalanceCoins).toBe(afterLastFreeSpin);
  });
});

describe('spin availability', () => {
  it('rejects spin when balance is below the selected bet', async () => {
    round = await startRound({
      balanceCoins: DEFAULT_BET * DEFAULT_LEVEL + 5,
    });

    round.store.bet.increaseLevel();
    const creditBefore = round.store.balance.balanceCoins;

    expect(round.store.requestSpin()).toBe(false);
    await vi.advanceTimersByTimeAsync(100);

    expect(round.store.round.stage).toBe('idle');
    expect(round.store.balance.balanceCoins).toBe(creditBefore);
  });
});
