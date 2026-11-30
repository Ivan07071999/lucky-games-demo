import { describe, expect, it } from 'vitest';
import { PhaseName } from '../src/fsm/transitions';
import { SlotStore } from '../src/stores/SlotStore';
import {
  createNoWinRound,
  createSlotState,
  createWinRound,
  DEFAULT_BET,
  DEFAULT_LEVEL,
  INITIAL_BALANCE,
} from './setup/slot-data';

const createReadyStore = (): SlotStore => {
  const store = new SlotStore();
  store.applyInitialState(createSlotState());
  store.setPhase(PhaseName.idle);
  return store;
};

const readBetControls = (store: SlotStore) => ({
  bet: store.bet.bet,
  level: store.bet.level,
  turbo: store.spinSettings.turboEnabled,
  spinMode: store.spinSettings.spinMode,
});

describe('SlotStore', () => {
  describe('session bootstrap', () => {
    it('restores balance and bet from initial state', () => {
      const store = createReadyStore();

      expect(store.balance.balanceCoins).toBe(INITIAL_BALANCE);
      expect(store.bet.bet).toBe(DEFAULT_BET);
      expect(store.bet.level).toBe(DEFAULT_LEVEL);
      expect(store.session.ready).toBe(true);
      expect(store.session.sessionId).not.toBeNull();
    });

    it('falls back to allowed values when last bet is invalid', () => {
      const store = new SlotStore();
      store.applyInitialState(
        createSlotState({
          lastBet: { bet: 999, level: 99, totalCoins: 99_999 },
        }),
      );

      expect(store.bet.bet).toBe(15);
      expect(store.bet.level).toBe(1);
    });
  });

  describe('player settings while idle', () => {
    it('changes bet, level, and spin mode in idle', () => {
      const store = createReadyStore();
      const before = readBetControls(store);

      store.bet.increaseLevel();
      store.bet.setBet(20);
      store.selectSpinMode('CASCADE');
      store.spinSettings.toggleTurbo();

      expect(readBetControls(store)).not.toEqual(before);
    });

    it('blocks bet and spin mode changes while a round is active', () => {
      const store = createReadyStore();
      store.round.startRound();
      const before = readBetControls(store);

      store.bet.increaseLevel();
      store.bet.setBet(50);
      store.selectSpinMode('HYBRID');

      expect(store.bet.bet).toBe(before.bet);
      expect(store.bet.level).toBe(before.level);
      expect(store.spinSettings.spinMode).toBe(before.spinMode);
    });

    it('blocks bet changes during free spins', () => {
      const store = createReadyStore();
      store.session.nextAction = 'FREE_SPIN';
      store.session.freeSpins = { remaining: 3, totalWinCoins: 0, stickyReels: [] };
      const before = readBetControls(store);

      store.bet.increaseLevel();
      store.bet.setBet(50);

      expect(readBetControls(store)).toEqual(before);
    });
  });

  describe('spin gating', () => {
    it('allows spin only with funds and a ready session', () => {
      const store = createReadyStore();
      expect(store.canSpin).toBe(true);

      store.balance.applyInitialBalance(0);
      expect(store.canSpin).toBe(false);
      expect(store.canPlaceBet).toBe(false);
    });

    it('rejects spin while auto-play is configuring', () => {
      const store = createReadyStore();
      store.autoPlay.openConfig();

      expect(store.requestSpin()).toBe(false);
      expect(store.round.stage).toBe('idle');
    });

    it('starts a waiting round when spin is accepted', () => {
      const store = createReadyStore();

      expect(store.requestSpin()).toBe(true);
      expect(store.round.stage).toBe('waitingResult');
    });
  });

  describe('round settlement', () => {
    it('applies server balance after a winning round', () => {
      const store = createReadyStore();
      const result = createWinRound(150, store.balance.balanceCoins);

      store.applyRoundResult(result);

      expect(store.balance.balanceCoins).toBe(result.balance.afterWin);
      expect(store.session.nextAction).toBe(result.nextAction);
    });

    it('keeps bet selection from the server round', () => {
      const store = createReadyStore();
      store.bet.setBet(20);
      store.bet.increaseLevel();
      const result = createNoWinRound(store.balance.balanceCoins);

      store.applyRoundResult(result);

      expect(store.bet.bet).toBe(result.bet.bet);
      expect(store.bet.level).toBe(result.bet.level);
    });
  });

  describe('demo spin settings', () => {
    it('clears anticipation demo when spin mode no longer supports it', () => {
      const store = createReadyStore();
      store.demoSettings.toggleAnticipation('CLASSIC');
      expect(store.demoSettings.anticipationEnabled).toBe(true);

      store.selectSpinMode('CASCADE');
      expect(store.demoSettings.anticipationEnabled).toBe(false);
    });
  });
});
