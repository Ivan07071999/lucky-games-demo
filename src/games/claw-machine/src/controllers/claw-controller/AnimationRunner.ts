import type { Application } from 'pixi.js';

type ProgressHandler = (progress: number) => void;

export class AnimationRunner {
  private readonly application: Application;

  constructor(application: Application) {
    this.application = application;
  }

  run(durationMs: number, signal: AbortSignal, updateProgress: ProgressHandler): Promise<void> {
    if (signal.aborted) return Promise.resolve();

    if (durationMs <= 0) {
      updateProgress(1);
      return Promise.resolve();
    }

    let elapsed = 0;

    return new Promise((resolve) => {
      const finish = (): void => {
        this.application.ticker.remove(update);
        signal.removeEventListener('abort', finish);
        resolve();
      };
      const update = (ticker: { deltaMS: number }): void => {
        elapsed += ticker.deltaMS;
        const progress = Math.min(1, elapsed / durationMs);
        updateProgress(progress);
        if (progress === 1) finish();
      };

      signal.addEventListener('abort', finish, { once: true });
      this.application.ticker.add(update);
    });
  }
}
