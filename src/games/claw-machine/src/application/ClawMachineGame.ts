import { Application } from 'pixi.js';
import { ClawAssetKey } from '../assets/ClawAssetKey';
import { AssetsController } from '../controllers/assets-controller/AssetsController';
import { GameContext } from '../runtime/GameContext';
import { MainScene } from '../scene/MainScene';

export class ClawMachineGame {
  private readonly assets = new AssetsController();
  private application: Application | null = null;
  private scene: MainScene | null = null;
  private context: GameContext | null = null;
  private stopped = false;
  private resetting = false;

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
    const machineTextures = {
      cabinetBody: this.assets.getTexture(ClawAssetKey.cabinetBody),
      roof: this.assets.getTexture(ClawAssetKey.roof),
      rack1: this.assets.getTexture(ClawAssetKey.rack1),
      rack2: this.assets.getTexture(ClawAssetKey.rack2),
      rack3: this.assets.getTexture(ClawAssetKey.rack3),
      rack4: this.assets.getTexture(ClawAssetKey.rack4),
    };
    const joystickTextures = {
      gate: this.assets.getTexture(ClawAssetKey.joystickGate),
      lever: this.assets.getTexture(ClawAssetKey.joystickLever),
    };
    const dropButtonTextures = {
      base: this.assets.getTexture(ClawAssetKey.dropButtonBase),
      cap: this.assets.getTexture(ClawAssetKey.dropButtonCap),
    };
    const prizeHatchTextures = {
      frame: this.assets.getTexture(ClawAssetKey.prizeHatchFrame),
      door: this.assets.getTexture(ClawAssetKey.prizeHatchDoor),
    };
    const glassTextures = {
      front: this.assets.getTexture(ClawAssetKey.glassFront),
      right: this.assets.getTexture(ClawAssetKey.glassRight),
    };
    const toyTextures = {
      frankenstein: this.assets.getTexture(ClawAssetKey.toyFrankenstein),
      ghost: this.assets.getTexture(ClawAssetKey.toyGhost),
      skeleton: this.assets.getTexture(ClawAssetKey.toySkeleton),
      vampire: this.assets.getTexture(ClawAssetKey.toyVampire),
      zombie: this.assets.getTexture(ClawAssetKey.toyZombie),
    };
    const scene = new MainScene({
      background: this.assets.getTexture(ClawAssetKey.background),
      machine: machineTextures,
      frontGlass: this.assets.getTexture(ClawAssetKey.frontGlass),
      sideGlass: this.assets.getTexture(ClawAssetKey.sideGlass),
      glass: glassTextures,
      claw: clawTextures,
      joystick: joystickTextures,
      dropButton: dropButtonTextures,
      prizeHatch: prizeHatchTextures,
      toys: toyTextures,
    });
    application.stage.addChild(scene);
    container.appendChild(application.canvas);
    this.application = application;
    this.scene = scene;
    application.renderer.on('resize', this.resizeScene);
    this.resizeScene();
    this.context = new GameContext(application, scene, this.requestReset);
    this.context.start();
  }

  stop(): void {
    this.stopped = true;
    void this.context?.stop();
    this.context = null;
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

  private readonly requestReset = (): void => {
    if (this.resetting || this.stopped) return;
    void this.resetSession().catch((error: unknown) => {
      console.error('Failed to reset claw machine', error);
    });
  };

  private async resetSession(): Promise<void> {
    const previous = this.context;
    this.context = null;
    this.resetting = true;

    try {
      await previous?.stop();
      if (this.stopped || !this.application || !this.scene) return;

      this.scene.reset();
      this.context = new GameContext(this.application, this.scene, this.requestReset);
      this.context.start();
    } finally {
      this.resetting = false;
    }
  }
}
