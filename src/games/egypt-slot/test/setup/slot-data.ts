import type {
  Bet,
  CascadeSequence,
  ReelGrid,
  RoundResult,
  SlotState,
  SymbolKey,
  Win,
} from '@lucky-games/contracts';
import { INITIAL_REELS, type ReelsMatrix } from '../../src/reels/reelsConfig';

export const SESSION_ID = 'c3ec6ee3-44bd-447b-95e6-f467426bf83a';
export const DEFAULT_BET = 15;
export const DEFAULT_LEVEL = 1;
export const INITIAL_BALANCE = 250_000;

const payouts: SlotState['config']['payouts'] = {
  defaultA: [1, 3, 5],
  defaultJ: [1, 3, 5],
  defaultK: [1, 3, 5],
  defaultQ: [1, 3, 5],
  highAnkh: [4, 8, 12],
  highEye: [3, 7, 11],
  highNecklace: [3, 6, 10],
  highScarab: [0, 0, 0],
  wild: [0, 0, 0],
};

export function createSlotState(overrides: Partial<SlotState> = {}): SlotState {
  return {
    sessionId: SESSION_ID,
    balanceCoins: INITIAL_BALANCE,
    freeSpins: { remaining: 0, totalWinCoins: 0, stickyReels: [] },
    lastBet: { bet: DEFAULT_BET, level: DEFAULT_LEVEL, totalCoins: DEFAULT_BET * DEFAULT_LEVEL },
    nextAction: 'SPIN',
    config: {
      bets: [15, 20, 50],
      levels: [1, 2, 5, 10],
      paylines: [],
      payouts,
      wildMultiplier: 3,
      scatterSymbol: 'highScarab',
      scatterTriggerCount: 3,
      freeSpinsAwarded: 8,
    },
    ...overrides,
  };
}

const emptyWild = {
  triggered: false,
  type: 'EXPANDING' as const,
  expandedReels: [] as number[],
  stickyReels: [] as number[],
  multipliers: {} as Record<string, number>,
};

const emptyFreeSpins = {
  triggered: false,
  awarded: 0,
  remaining: 0,
  totalWinCoins: 0,
};

function gridFromMatrix(matrix: ReelsMatrix): ReelGrid {
  return matrix.map((column) => [...column]) as ReelGrid;
}

function createWin(symbol: SymbolKey, payoutCoins: number): Win {
  return {
    lineId: 0,
    symbol,
    count: 3,
    positions: [
      [0, 1],
      [1, 1],
      [2, 1],
    ],
    basePayoutCoins: payoutCoins,
    multiplier: 1,
    payoutCoins,
  };
}

export type RoundFixtureOptions = {
  bet?: Bet;
  balanceBefore?: number;
  totalWinCoins?: number;
  reels?: ReelsMatrix;
  wins?: Win[];
  mode?: RoundResult['mode'];
  nextAction?: RoundResult['nextAction'];
  freeSpins?: RoundResult['features']['freeSpins'];
  wild?: RoundResult['features']['wild'];
  cascade?: CascadeSequence;
  spinMode?: RoundResult['spinMode'];
  presentation?: RoundResult['presentation'];
};

export function createRoundResult(options: RoundFixtureOptions = {}): RoundResult {
  const bet = options.bet ?? {
    bet: DEFAULT_BET,
    level: DEFAULT_LEVEL,
    totalCoins: DEFAULT_BET * DEFAULT_LEVEL,
    paylineCount: 5,
  };
  const balanceBefore = options.balanceBefore ?? INITIAL_BALANCE;
  const totalWinCoins = options.totalWinCoins ?? 0;
  const afterBet = balanceBefore - bet.totalCoins;
  const afterWin = afterBet + totalWinCoins;
  const reels = gridFromMatrix(options.reels ?? INITIAL_REELS);
  const wins = options.wins ?? (totalWinCoins > 0 ? [createWin('highAnkh', totalWinCoins)] : []);

  return {
    requestId: 'req-1',
    roundId: 'round-1',
    status: 'completed',
    mode: options.mode ?? 'BASE_GAME',
    spinMode: options.spinMode,
    isWin: totalWinCoins > 0,
    netCoins: totalWinCoins - bet.totalCoins,
    bet,
    balance: { before: balanceBefore, afterBet, afterWin },
    reels,
    wins,
    totalWinCoins,
    winType: totalWinCoins > 0 ? 'NORMAL_WIN' : undefined,
    features: {
      wild: options.wild ?? emptyWild,
      freeSpins: options.freeSpins ?? emptyFreeSpins,
    },
    animations: [],
    presentation: options.presentation ?? { anticipation: null },
    cascade: options.cascade,
    nextAction: options.nextAction ?? 'SPIN',
  };
}

export function createNoWinRound(balanceBefore = INITIAL_BALANCE): RoundResult {
  return createRoundResult({ balanceBefore, totalWinCoins: 0, wins: [] });
}

export function createWinRound(totalWinCoins = 150, balanceBefore = INITIAL_BALANCE): RoundResult {
  return createRoundResult({ balanceBefore, totalWinCoins });
}

export function createFreeSpinsTriggerRound(balanceBefore = INITIAL_BALANCE): RoundResult {
  return createRoundResult({
    balanceBefore,
    totalWinCoins: 0,
    wins: [],
    nextAction: 'FREE_SPIN',
    freeSpins: {
      triggered: true,
      awarded: 8,
      remaining: 8,
      totalWinCoins: 0,
    },
  });
}

export function createFreeSpinRound(
  remaining: number,
  totalWinCoins = 60,
  balanceBefore = INITIAL_BALANCE,
): RoundResult {
  const nextAction = remaining > 1 ? 'FREE_SPIN' : 'SPIN';
  return createRoundResult({
    balanceBefore,
    totalWinCoins,
    mode: 'FREE_SPINS',
    nextAction,
    freeSpins: {
      triggered: true,
      awarded: 8,
      remaining: remaining - 1,
      totalWinCoins,
    },
  });
}

export function createCascadeRound(balanceBefore = INITIAL_BALANCE): RoundResult {
  const initialReels = gridFromMatrix(INITIAL_REELS);
  const cascade: CascadeSequence = {
    initialReels,
    steps: [
      {
        reels: initialReels,
        wins: [createWin('highAnkh', 40)],
        removedPositions: [[0, 1]],
        after: initialReels,
        payoutCoins: 40,
      },
      {
        reels: initialReels,
        wins: [],
        removedPositions: [],
        after: initialReels,
        payoutCoins: 0,
      },
    ],
  };
  return createRoundResult({
    balanceBefore,
    totalWinCoins: 40,
    spinMode: 'CASCADE',
    cascade,
    reels: INITIAL_REELS,
  });
}
