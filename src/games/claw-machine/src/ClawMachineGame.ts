import { Application } from 'pixi.js';
import { MainScene } from './scene/MainScene';

export class ClawMachineGame {
  private application: Application | null = null;
  private stopped = false;

  async start(container: HTMLElement): Promise<void> {
    const application = new Application();

    try {
      await application.init({
        resizeTo: window,
        background: 0x1b1621,
        antialias: true,
      });
    } catch (error) {
      if (application.renderer) application.destroy();
      else application.stage.destroy({ children: true });
      throw error;
    }

    if (this.stopped) {
      application.destroy();
      return;
    }

    application.stage.addChild(new MainScene());
    container.appendChild(application.canvas);
    this.application = application;
  }

  stop(): void {
    this.stopped = true;
    this.application?.destroy(true, { children: true });
    this.application = null;
  }
}
