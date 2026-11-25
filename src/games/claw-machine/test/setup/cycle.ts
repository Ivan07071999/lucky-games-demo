import type { Application } from 'pixi.js';
import { vi, type Mock } from 'vitest';

import type { ToyFallOutcome } from '../../src/controllers/claw-controller/ClawDeliveryController';
import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawController } from '../../src/controllers/claw-controller/ClawController';
import { PrizeController } from '../../src/controllers/PrizeController';
import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName, clawPhaseTransitions, PhaseManager } from '../../src/fsm';
import type { PerformGrabResult } from '../../src/mechanics/performGrab';
import type { Toy } from '../../src/mechanics/ToyField';
import { ToyField } from '../../src/mechanics/ToyField';
import { createClawPhases } from '../../src/phases-flow/createClawPhases';
import type {
  ClawHudViewState,
  ClawSceneMotionView,
  ToyKind,
} from '../../src/scene/clawSceneTypes';
import { GameStore } from '../../src/stores/GameStore';

export type CycleTimeDriver = {
  advance(ms: number): Promise<void>;
};

export type CycleScene = ClawSceneMotionView &
  Partial<{
    updateHud(state: ClawHudViewState): void;
    showPrize(kind: ToyKind): void;
    setPrizeProgress(progress: number): void;
    hidePrize(): void;
  }>;

/** Per-round rolls in call order: grab, transport will-slip, optional slip-progress. */
export type CycleRandomRoll = {
  grab?: number;
  transportWillSlip?: number;
  transportSlipProgress?: number;
};

export type CycleRandomSpec = CycleRandomRoll | CycleRandomRoll[] | (() => number);

export const cycleRandomWin = (): CycleRandomRoll => ({
  grab: 0,
  transportWillSlip: 1,
});

export const cycleRandomMiss = (): CycleRandomRoll => ({
  grab: CLAW_MACHINE_CONFIG.gameplay.grabSuccessChance,
  transportWillSlip: 1,
});

export const cycleRandomSlip = (): CycleRandomRoll => ({
  grab: 0,
  transportWillSlip: 0,
  transportSlipProgress: 0,
});

export function createCycleRandom(spec: CycleRandomSpec = cycleRandomWin()): () => number {
  if (typeof spec === 'function') return spec;

  const rounds = Array.isArray(spec) ? spec : [spec];
  const { transportSlipChance } = CLAW_MACHINE_CONFIG.gameplay;
  const queue: number[] = [];

  for (const round of rounds) {
    queue.push(round.grab ?? 0);
    const willSlipRoll = round.transportWillSlip ?? 1;
    queue.push(willSlipRoll);
    if (willSlipRoll < transportSlipChance) {
      queue.push(round.transportSlipProgress ?? 0.5);
    }
  }

  let index = 0;
  return () => {
    if (index < queue.length) return queue[index++]!;
    return queue.at(-1) ?? 1;
  };
}

export type CreateCycleOptions = {
  random?: CycleRandomSpec;
  toys?: Toy[];
  canMove?: () => boolean;
  driver?: CycleTimeDriver;
  scene?: CycleScene;
};

export type CycleHandle = {
  readonly store: GameStore;
  readonly events: GameEmitter<ClawGameEvents>;
  readonly claw: ClawController;
  readonly prize: PrizeController;
  readonly manager: PhaseManager<ClawPhaseName, typeof clawPhaseTransitions>;
  readonly scene: CycleScene;
  readonly hudStates: ClawHudViewState[];
  readonly prizePresentation: {
    shown: ToyKind[];
    hidden: number;
    progress: number[];
  };
  tick(deltaMS?: number): void;
  startCycle(): void;
  drop(): void;
  abort(): Promise<void>;
  advanceToPhase(phase: ClawPhaseName, options?: { timeoutMs?: number }): Promise<void>;
  getListenerCount(): number;
  run: Promise<void> | null;
};

function defaultDriver(): CycleTimeDriver {
  return {
    advance: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  };
}

export type TickerHarness = {
  application: Application;
  callbacks: Set<(ticker: { deltaMS: number }) => void>;
  tick(deltaMS: number): void;
};

export function createTickerHarness(): TickerHarness {
  const callbacks = new Set<(ticker: { deltaMS: number }) => void>();
  const application = {
    ticker: {
      add: (callback: (ticker: { deltaMS: number }) => void) => callbacks.add(callback),
      remove: (callback: (ticker: { deltaMS: number }) => void) => callbacks.delete(callback),
    },
  } as unknown as Application;

  return {
    application,
    callbacks,
    tick(deltaMS: number): void {
      for (const callback of [...callbacks]) {
        callback({ deltaMS });
      }
    },
  };
}

function defaultToyUnderClaw(kind: Toy['kind'] = 'ghost'): Toy {
  const { clawHome } = CLAW_MACHINE_CONFIG.gameplay;
  return { id: 'cycle-toy-1', kind, x: clawHome.x, y: clawHome.y, state: 'onField' };
}

export function createCycleHarness(options: CreateCycleOptions = {}): CycleHandle {
  const ticker = createTickerHarness();
  const hudStates: ClawHudViewState[] = [];
  const prizePresentation = {
    shown: [] as ToyKind[],
    hidden: 0,
    progress: [] as number[],
  };

  const baseScene: CycleScene = options.scene ?? {
    updateClaw: () => undefined,
    updateToys: () => undefined,
    updateHud: (state) => hudStates.push(state),
    showPrize: (kind) => prizePresentation.shown.push(kind),
    setPrizeProgress: (value) => prizePresentation.progress.push(value),
    hidePrize: () => {
      prizePresentation.hidden += 1;
    },
  };

  const store = new GameStore();
  const events = new GameEmitter<ClawGameEvents>();
  const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, options.toys ?? [defaultToyUnderClaw()]);
  const canMove = options.canMove ?? (() => store.canMove);
  const claw = new ClawController(
    ticker.application,
    baseScene,
    canMove,
    field,
    createCycleRandom(options.random),
  );
  const prize = new PrizeController(ticker.application, baseScene);

  const updateHud = (): void => {
    baseScene.updateHud?.({
      dropEnabled: store.canDrop,
      directionsEnabled: store.canMove,
    });
  };

  const phases = createClawPhases(claw, prize, store, events, updateHud);
  const manager = new PhaseManager(
    ClawPhaseName.booting,
    phases,
    clawPhaseTransitions,
    () => {
      claw.stop();
      events.destroy();
    },
    store,
  );

  const driver = options.driver ?? defaultDriver();
  let run: Promise<void> | null = null;

  const handle: CycleHandle = {
    store,
    events,
    claw,
    prize,
    manager,
    scene: baseScene,
    hudStates,
    prizePresentation,
    run,
    tick(deltaMS = 16) {
      ticker.tick(deltaMS);
    },
    startCycle() {
      claw.start();
      run = manager.start().catch(() => undefined);
      handle.run = run;
    },
    drop() {
      events.emit('ui:dropRequested');
    },
    async abort() {
      manager.stop();
      await (run ?? Promise.resolve());
    },
    async advanceToPhase(target, advanceOptions = {}) {
      const timeoutMs = advanceOptions.timeoutMs ?? 120_000;
      const deadline = Date.now() + timeoutMs;
      while (manager.currentState !== target) {
        if (manager.isStopped) {
          throw new Error(
            `Phase manager stopped while waiting for ${target} (at ${manager.currentState})`,
          );
        }
        if (Date.now() > deadline) {
          throw new Error(`Timed out waiting for phase ${target}; current=${manager.currentState}`);
        }
        const stepMs = 32;
        handle.tick(stepMs);
        await driver.advance(stepMs);
        await Promise.resolve();
      }
    },
    getListenerCount() {
      return ticker.callbacks.size;
    },
  };

  return handle;
}

export function toyAtClawHome(id: string, kind: Toy['kind'] = 'ghost'): Toy {
  const { clawHome } = CLAW_MACHINE_CONFIG.gameplay;
  return { id, kind, x: clawHome.x, y: clawHome.y, state: 'onField' };
}

export function motionSceneStub() {
  return {
    updateClaw: () => undefined,
    updateToys: () => undefined,
  };
}

export const phaseFlowSampleToy: Toy = {
  id: 'toy-1',
  kind: 'vampire',
  x: 120,
  y: 80,
  state: 'onField',
};

export type ClawHarness = {
  claw: ClawController;
  render: Mock<() => void>;
  prepareGrabDepth: Mock<() => number>;
  animateTo: Mock<
    (
      target: { x?: number; y?: number; z?: number },
      durationMs: number,
      signal: AbortSignal,
    ) => Promise<void>
  >;
  closeClaw: Mock<() => void>;
  tryGrab: Mock<() => PerformGrabResult>;
  animateFailedGrab: Mock<(toyId: string, signal: AbortSignal) => Promise<void>>;
  getToy: Mock<(id: string) => Toy | undefined>;
  moveToChute: Mock<(signal: AbortSignal) => Promise<string | null>>;
  releaseCarriedToy: Mock<() => string | null>;
  waitForToyOutcome: Mock<(id: string, signal: AbortSignal) => Promise<ToyFallOutcome>>;
  openClaw: Mock<() => void>;
};

export function createClawHarness(): ClawHarness {
  const render = vi.fn();
  const prepareGrabDepth = vi.fn(() => 55);
  const animateTo = vi.fn(async () => {});
  const closeClaw = vi.fn();
  const tryGrab = vi.fn<() => PerformGrabResult>();
  const animateFailedGrab = vi.fn(async () => {});
  const getToy = vi.fn<(id: string) => Toy | undefined>();
  const moveToChute = vi.fn(async () => null as string | null);
  const releaseCarriedToy = vi.fn(() => null as string | null);
  const waitForToyOutcome = vi.fn(async () => 'settled' as ToyFallOutcome);
  const openClaw = vi.fn();

  const claw = {
    render,
    prepareGrabDepth,
    animateTo,
    closeClaw,
    tryGrab,
    animateFailedGrab,
    getToy,
    moveToChute,
    releaseCarriedToy,
    waitForToyOutcome,
    openClaw,
  } as unknown as ClawController;

  return {
    claw,
    render,
    prepareGrabDepth,
    animateTo,
    closeClaw,
    tryGrab,
    animateFailedGrab,
    getToy,
    moveToChute,
    releaseCarriedToy,
    waitForToyOutcome,
    openClaw,
  };
}

export type PrizeOutputHarness = {
  prizeOutput: PrizeController;
  present: Mock<(kind: string, signal: AbortSignal) => Promise<void>>;
};

export function createPrizeOutputHarness(): PrizeOutputHarness {
  const present = vi.fn(async () => {});
  const prizeOutput = { present } as unknown as PrizeController;
  return { prizeOutput, present };
}

export function freshAbortSignal(): AbortSignal {
  return new AbortController().signal;
}

export function createPrizeSceneSpies() {
  return {
    showPrize: vi.fn(),
    setPrizeProgress: vi.fn(),
    hidePrize: vi.fn(),
  };
}

export const noopPhasePresentation = (): void => undefined;
