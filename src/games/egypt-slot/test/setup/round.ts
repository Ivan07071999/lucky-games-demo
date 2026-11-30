import type { RoundResult, SpinMode } from '@lucky-games/contracts';
import { when } from 'mobx';
import { vi } from 'vitest';
import { AutoPlayController } from '../../src/controllers/auto-play-controller/AutoPlayController';
import { BalanceController } from '../../src/controllers/balance-controller/BalanceController';
import type { FreeSpinsThemeController } from '../../src/controllers/free-spins-theme-controller/FreeSpinsThemeController';
import { ReelsController } from '../../src/controllers/reels-controller/ReelsController';
import type { GameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { FreeSpinsPhase } from '../../src/phases-flow/free-spins';
import { FreeSpinsIntroPhase } from '../../src/phases-flow/free-spins-intro';
import { FreeSpinsOutroPhase } from '../../src/phases-flow/free-spins-outro';
import { IdlePhase } from '../../src/phases-flow/idle';
import { RecoveringPhase } from '../../src/phases-flow/recovering';
import { ResultPhase } from '../../src/phases-flow/result';
import { SpinningPhase } from '../../src/phases-flow/spinning';
import type { SlotApi } from '../../src/network/SlotApi';
import { SlotApiError } from '../../src/network/SlotApiError';
import { PhaseManager } from '../../src/fsm/PhaseManager';
import { PhaseName, phaseTransitions } from '../../src/fsm/transitions';
import type { GameMessages } from '../../src/runtime/GameContext';
import { SlotStore } from '../../src/stores/SlotStore';
import {
  createAudioStub,
  createReelsMachineStub,
  createSceneStub,
  createThemeStub,
  type PresentationLog,
} from './doubles';
import {
  createCascadeRound,
  createFreeSpinRound,
  createFreeSpinsTriggerRound,
  createNoWinRound,
  createSlotState,
  createWinRound,
  INITIAL_BALANCE,
} from './slot-data';

export type RoundScenario = 'win' | 'noWin' | 'cascade' | 'freeSpinsTrigger' | 'freeSpin' | 'error';

export type TransportMock = {
  spin: ReturnType<typeof vi.fn>;
  freeSpin: ReturnType<typeof vi.fn>;
  recoverPendingRound: ReturnType<typeof vi.fn>;
  hasPendingRound: boolean;
  pendingAction: 'SPIN' | 'FREE_SPIN' | null;
  pendingSpinMode: SpinMode;
};

export type RoundOptions = {
  scenario?: RoundScenario;
  balanceCoins?: number;
  freeSpinsRemaining?: number;
  initialResults?: RoundResult[];
  resultFactory?: (
    options: { bet: { bet: number; level: number; totalCoins: number }; balanceBefore: number },
    spinMode: SpinMode,
  ) => RoundResult | Promise<RoundResult>;
  transport?: Partial<TransportMock>;
};

export type Round = {
  store: SlotStore;
  emitter: GameEmitter<GameEvents>;
  reels: ReelsController;
  machine: ReturnType<typeof createReelsMachineStub>;
  api: TransportMock & SlotApi;
  manager: PhaseManager<PhaseName, typeof phaseTransitions>;
  log: PresentationLog;
  errors: string[];
  queueSpin: (result: RoundResult) => void;
  queueError: (error: unknown) => void;
  waitForPhase: (phase: PhaseName) => Promise<void>;
  requestSpin: () => void;
  playSpin: () => Promise<RoundResult>;
  stop: () => Promise<void>;
  run: Promise<void>;
};

const messages: GameMessages = {
  loading: 'Loading',
  loadError: 'Load failed',
  recoveringRound: 'Recovering round',
  recoverRoundError: 'Recover round failed',
  incompatibleServer: 'Incompatible server',
  retry: 'Retry',
  insufficientBalance: 'Insufficient balance',
};

function createTransport(
  scenario: RoundScenario,
  results: RoundResult[],
  errors: unknown[],
  overrides: Partial<TransportMock> = {},
): TransportMock {
  const takeNext = (): RoundResult => {
    if (errors.length > 0) throw errors.shift();
    const next = results.shift();
    if (!next) throw new SlotApiError('No mock round result');
    return next;
  };

  const transport: TransportMock = {
    spin: vi.fn(async () => takeNext()),
    freeSpin: vi.fn(async () => takeNext()),
    recoverPendingRound: vi.fn(async () => takeNext()),
    hasPendingRound: scenario === 'error' ? (overrides.hasPendingRound ?? false) : false,
    pendingAction: overrides.pendingAction ?? null,
    pendingSpinMode: overrides.pendingSpinMode ?? 'CLASSIC',
    ...overrides,
  };

  if (
    scenario === 'error' &&
    transport.hasPendingRound === false &&
    overrides.hasPendingRound === undefined
  ) {
    transport.hasPendingRound = true;
    transport.pendingAction = 'SPIN';
  }

  return transport;
}

export function createRound(options: RoundOptions = {}): Round {
  const log: PresentationLog = [];
  const errors: unknown[] = [];
  const results: RoundResult[] = options.initialResults ? [...options.initialResults] : [];
  const scenario = options.scenario ?? 'win';

  const store = new SlotStore();
  const state = createSlotState({
    ...(options.balanceCoins !== undefined ? { balanceCoins: options.balanceCoins } : {}),
    ...(options.freeSpinsRemaining !== undefined
      ? {
          freeSpins: {
            remaining: options.freeSpinsRemaining,
            totalWinCoins: 0,
            stickyReels: [],
          },
          nextAction: 'FREE_SPIN' as const,
        }
      : {}),
  });
  store.applyInitialState(state);
  store.setPhase(PhaseName.idle);

  const emitter = new GameEmitter<GameEvents>();
  const machine = createReelsMachineStub(log);
  const scene = createSceneStub(machine, log);
  const audio = createAudioStub();
  const balance = new BalanceController(store.balance);
  const reels = new ReelsController(
    scene,
    emitter,
    store.round,
    () => store.spinSettings.turboEnabled,
  );
  const autoPlay = new AutoPlayController(store, emitter);
  const theme = createThemeStub(log) as unknown as FreeSpinsThemeController;

  const transport = createTransport(scenario, results, errors, options.transport);
  const api = transport as TransportMock & SlotApi;

  const phases = {
    [PhaseName.idle]: new IdlePhase(store, emitter, autoPlay),
    [PhaseName.spinning]: new SpinningPhase(api, store, scene, reels, balance, autoPlay),
    [PhaseName.result]: new ResultPhase(store, emitter, reels, balance, audio, scene),
    [PhaseName.freeSpins]: new FreeSpinsPhase(api, store, scene, reels),
    [PhaseName.recovering]: new RecoveringPhase(api, store, scene, reels, balance, messages),
    [PhaseName.freeSpinsIntro]: new FreeSpinsIntroPhase(theme),
    [PhaseName.freeSpinsOutro]: new FreeSpinsOutroPhase(theme),
  };

  const manager = new PhaseManager(
    PhaseName.idle,
    phases as never,
    phaseTransitions,
    () => {
      autoPlay.destroy();
      reels.destroy();
      emitter.destroy();
    },
    store,
  );

  const waitForPhase = (phase: PhaseName): Promise<void> =>
    when(() => store.currentPhase === phase);

  const queueSpin = (result: RoundResult): void => {
    results.push(result);
  };

  const queueError = (error: unknown): void => {
    errors.push(error);
  };

  const requestSpin = (): void => {
    if (!store.requestSpin()) throw new Error('Spin was rejected by store');
    emitter.emit('ui:spinRequested');
  };

  const playSpin = async (): Promise<RoundResult> => {
    if (options.resultFactory) {
      const bet = {
        bet: store.bet.bet,
        level: store.bet.level,
        totalCoins: store.bet.totalBetCoins,
      };
      const produced = await options.resultFactory(
        { bet, balanceBefore: store.balance.balanceCoins },
        store.spinSettings.spinMode,
      );
      queueSpin(produced);
    }

    const completion = emitter.waitFor('round:completed', { timeoutMs: 30_000 });
    requestSpin();
    const result = await completion;
    await vi.runAllTimersAsync();
    return result;
  };

  const run = manager.start();
  const errorLog: string[] = [];
  const unsubscribe = emitter.on('ui:maxBetInsufficientBalance', () =>
    errorLog.push('insufficient'),
  );

  return {
    store,
    emitter,
    reels,
    machine,
    api,
    manager,
    log,
    errors: errorLog,
    queueSpin,
    queueError,
    waitForPhase,
    requestSpin,
    playSpin,
    stop: async () => {
      unsubscribe();
      manager.stop();
      await run.catch(() => undefined);
    },
    run,
  };
}

function defaultResultsForScenario(options: RoundOptions): RoundResult[] {
  const balance = options.balanceCoins ?? INITIAL_BALANCE;
  switch (options.scenario ?? 'win') {
    case 'noWin':
      return [createNoWinRound(balance)];
    case 'win':
      return [createWinRound(150, balance)];
    case 'cascade':
      return [createCascadeRound(balance)];
    case 'freeSpinsTrigger':
      return [createFreeSpinsTriggerRound(balance), createFreeSpinRound(8, 30, balance - 15)];
    case 'freeSpin':
      return [createFreeSpinRound(options.freeSpinsRemaining ?? 2, 40, balance)];
    case 'error':
      return [];
    default:
      return [createWinRound(150, balance)];
  }
}

export async function startRound(options: RoundOptions = {}): Promise<Round> {
  const round = createRound({
    ...options,
    initialResults: options.initialResults ?? defaultResultsForScenario(options),
  });
  await round.waitForPhase(PhaseName.idle);
  return round;
}
