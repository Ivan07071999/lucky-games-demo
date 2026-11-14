import { Application } from 'pixi.js';
import { GameContext } from './runtime/GameContext';
import { MainScene } from './scene/MainScene';

export class ClawMachineGame {
  private application: Application | null = null;
  private scene: MainScene | null = null;
  private context: GameContext | null = null;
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

    const scene = new MainScene();
    application.stage.addChild(scene);
    container.appendChild(application.canvas);
    this.application = application;
    this.scene = scene;
    application.renderer.on('resize', this.resizeScene);
    this.resizeScene();
    this.context = new GameContext(application, scene);
    this.context.start();
  }

  stop(): void {
    this.stopped = true;
    this.context?.stop();
    this.context = null;
    this.application?.renderer.off('resize', this.resizeScene);
    this.application?.destroy(true, { children: true });
    this.application = null;
    this.scene = null;
  }

  private readonly resizeScene = (): void => {
    if (!this.application || !this.scene) return;
    this.scene.resize(this.application.screen.width, this.application.screen.height);
  };
}
