import type { Texture } from 'pixi.js';
import type { ClawAssetKey } from '../../assets/ClawAssetKey';
import { ClawAssetLoader } from '../../assets/ClawAssetLoader';

export class AssetsController {
  private readonly loader = new ClawAssetLoader();

  loadAll(): Promise<void> {
    return this.loader.loadAll();
  }

  getTexture(key: ClawAssetKey): Texture {
    return this.loader.getTexture(key);
  }

  destroy(): void {
    this.loader.destroy();
  }
}
