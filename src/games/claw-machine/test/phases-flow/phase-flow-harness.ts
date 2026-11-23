import { vi, type Mock } from 'vitest';

import type { ClawController } from '../../src/controllers/claw-controller/ClawController';
import type { ToyFallOutcome } from '../../src/controllers/claw-controller/ClawDeliveryController';
import type { PrizeController } from '../../src/controllers/PrizeController';
import type { PerformGrabResult } from '../../src/mechanics/performGrab';
import type { Toy } from '../../src/mechanics/ToyField';

export const sampleToy: Toy = {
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
