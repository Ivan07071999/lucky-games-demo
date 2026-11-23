import type { Application } from 'pixi.js';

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

export function motionSceneStub() {
  return {
    updateClaw: () => undefined,
    updateToys: () => undefined,
  };
}
