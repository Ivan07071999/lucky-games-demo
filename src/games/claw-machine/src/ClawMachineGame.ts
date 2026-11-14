import { Application } from 'pixi.js';
import { ClawAssetKey } from './assets/ClawAssetKey';
import { AssetsController } from './controllers/assets-controller/AssetsController';
import { MainScene } from './scene/MainScene';

export class ClawMachineGame {
  private readonly assets = new AssetsController();
  private application: Application | null = null;
  private scene: MainScene | null = null;
  private stopped = false;

  async start(container: HTMLElement): Promise<void> {
    try {
      await this.assets.loadAll();
    } catch (error) {
      this.assets.destroy();
      throw error;
    }

    if (this.stopped) return;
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
      this.assets.destroy();
      throw error;
    }

    if (this.stopped) {
      application.destroy();
      return;
    }

    const clawTextures = {
      connector: this.assets.getTexture(ClawAssetKey.connector),
      hub: this.assets.getTexture(ClawAssetKey.hub),
      bronzePivot: this.assets.getTexture(ClawAssetKey.bronzePivot),
      bronzeRivet: this.assets.getTexture(ClawAssetKey.bronzeRivet),
      prong: this.assets.getTexture(ClawAssetKey.prong),
    };
    const scene = new MainScene(
      this.assets.getTexture(ClawAssetKey.background),
      this.assets.getTexture(ClawAssetKey.machine),
      this.assets.getTexture(ClawAssetKey.glassChamber),
      clawTextures,
    );
    application.stage.addChild(scene);
    container.appendChild(application.canvas);
    this.application = application;
    this.scene = scene;
    application.renderer.on('resize', this.resizeScene);
    this.resizeScene();
  }

  stop(): void {
    this.stopped = true;
    this.application?.renderer.off('resize', this.resizeScene);
    this.application?.destroy(true, { children: true });
    this.application = null;
    this.scene = null;
    this.assets.destroy();
  }

  private readonly resizeScene = (): void => {
    if (!this.application || !this.scene) return;
    this.scene.resize(this.application.screen.width, this.application.screen.height);
  };
}
