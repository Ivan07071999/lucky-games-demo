import type { Application } from 'pixi.js';
import { CLAW_MACHINE_CONFIG } from '../config';
import type { ToyKind } from '../scene/clawSceneTypes';
import type { MainScene } from '../scene/MainScene';

export class PrizeController {
  private readonly application: Application;
  private readonly scene: MainScene;

  constructor(application: Application, scene: MainScene) {
    this.application = application;
    this.scene = scene;
  }

  present(kind: ToyKind, signal: AbortSignal): Promise<void> {
    this.scene.showPrize(kind);
    let elapsed = 0;
    const duration = CLAW_MACHINE_CONFIG.presentation.prizeDropDurationMs;

    return new Promise((resolve) => {
      const finish = (): void => {
        this.application.ticker.remove(update);
        signal.removeEventListener('abort', finish);
        this.scene.hidePrize();
        resolve();
      };
      const update = (ticker: { deltaMS: number }): void => {
        elapsed += ticker.deltaMS;
        this.scene.setPrizeProgress(Math.min(1, elapsed / duration));
        if (elapsed >= duration) finish();
      };

      if (signal.aborted) {
        finish();
        return;
      }
      signal.addEventListener('abort', finish, { once: true });
      this.application.ticker.add(update);
    });
  }
}
