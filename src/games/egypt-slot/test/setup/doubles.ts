import type { CascadeSequence, ReelGrid, Win } from '@lucky-games/contracts';
import { vi } from 'vitest';
import type { AudioController } from '../../src/controllers/audio-controller/AudioController';
import type { MainSceneController } from '../../src/controllers/main-scene-controller/MainSceneController';
import { INITIAL_REELS, type ReelsMatrix } from '../../src/reels/reelsConfig';
import type { ReelsCommand } from '../../src/reelsMachine/commands';
import type { ReelsMachine } from '../../src/reelsMachine/ReelsMachine';

export type PresentationLog = string[];

export type ReelsMachineStub = Pick<
  ReelsMachine,
  | 'spin'
  | 'startCascade'
  | 'playCascade'
  | 'land'
  | 'requestQuickStop'
  | 'quickStopCascade'
  | 'setSymbols'
  | 'showWild'
  | 'showWins'
  | 'showFreeSpinsTrigger'
> & {
  readGrid: () => ReelGrid;
};

export function createReelsMachineStub(log: PresentationLog): ReelsMachineStub {
  let grid: ReelGrid = INITIAL_REELS.map((column) => [...column]) as ReelGrid;
  let quickStop = false;

  return {
    spin: vi.fn(() => {
      log.push('spin');
    }),
    startCascade: vi.fn(() => {
      log.push('startCascade');
    }),
    playCascade: vi.fn(async (sequence: CascadeSequence) => {
      log.push('cascade');
      if (quickStop) log.push('cascadeSlam');
      quickStop = false;
      grid = sequence.steps.at(-1)?.after ?? grid;
    }),
    land: vi.fn(async (reels: ReelsMatrix) => {
      if (quickStop) log.push('slam');
      quickStop = false;
      grid = reels.map((column: readonly string[]) => [...column]) as ReelGrid;
      log.push('land');
    }),
    requestQuickStop: vi.fn(async (reels: ReelsMatrix) => {
      quickStop = true;
      grid = reels.map((column: readonly string[]) => [...column]) as ReelGrid;
      log.push('slam');
    }),
    quickStopCascade: vi.fn((reels: ReelsMatrix) => {
      quickStop = true;
      grid = reels.map((column: readonly string[]) => [...column]) as ReelGrid;
    }),
    setSymbols: vi.fn((reels: ReelsMatrix) => {
      grid = reels.map((column: readonly string[]) => [...column]) as ReelGrid;
      log.push('setReels');
    }),
    showWild: vi.fn(async () => {
      log.push('showWild');
    }),
    showWins: vi.fn(async (wins: readonly Win[]) => {
      if (wins.length > 0) log.push('showWinLines');
    }),
    showFreeSpinsTrigger: vi.fn(async () => {
      log.push('showFreeSpinsTrigger');
    }),
    readGrid: () => grid.map((column) => [...column]) as ReelGrid,
  };
}

export function createSceneStub(
  machine: ReelsMachineStub,
  log: PresentationLog,
): MainSceneController {
  return {
    executeReels: (command: ReelsCommand, signal: AbortSignal) =>
      command(machine as unknown as ReelsMachine, signal),
    clearError: () => {
      log.push('clearError');
    },
    showError: (message: string) => {
      log.push(`error:${message}`);
    },
    hideWinPopup: () => {
      log.push('hideWinPopup');
    },
    showWinPopup: () => {
      log.push('showWinPopup');
      return false;
    },
    showFreeSpinsTransition: vi.fn(async () => {
      log.push('freeSpinsTransition');
    }),
  } as unknown as MainSceneController;
}

export function createAudioStub(): AudioController {
  return {
    playWin: vi.fn(async () => undefined),
    playLose: vi.fn(async () => undefined),
    setTurbo: vi.fn(),
    destroy: vi.fn(),
  } as unknown as AudioController;
}

export function createThemeStub(log?: PresentationLog) {
  return {
    enter: vi.fn(async () => {
      log?.push('themeEnter');
    }),
    leave: vi.fn(async () => {
      log?.push('themeLeave');
    }),
  };
}
