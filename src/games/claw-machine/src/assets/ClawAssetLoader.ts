import { Assets, type Texture } from 'pixi.js';
import type { ClawAssetKey } from './ClawAssetKey';
import { CLAW_IMAGE_BUNDLE, registerClawAssets } from './registerClawAssets';

// The bundle is shared by all game instances, so it stays loaded until the last one releases it.
let users = 0;
let loading: Promise<void> | null = null;
let unloading: Promise<void> | null = null;

function acquireBundle(): Promise<void> {
  users++;
  if (!loading) {
    loading = (async () => {
      if (unloading) await unloading;
      registerClawAssets();
      await Assets.loadBundle(CLAW_IMAGE_BUNDLE);
    })();
  }
  return loading;
}

function releaseBundle(): void {
  users--;
  if (users > 0 || !loading) return;

  const finishedLoading = loading;
  loading = null;
  const pending = finishedLoading
    .catch(() => undefined)
    .then(() => Assets.unloadBundle(CLAW_IMAGE_BUNDLE))
    .catch((error: unknown) => {
      console.warn('Failed to unload claw machine images', error);
    })
    .finally(() => {
      if (unloading === pending) unloading = null;
    });
  unloading = pending;
}

export class ClawAssetLoader {
  private request: Promise<void> | null = null;
  private ready = false;
  private disposed = false;

  loadAll(): Promise<void> {
    if (this.disposed) return Promise.reject(new Error('Claw asset loader has been destroyed'));

    if (!this.request) {
      this.request = acquireBundle().then(
        () => {
          if (this.disposed) throw new Error('Claw asset loader has been destroyed');
          this.ready = true;
        },
        (error: unknown) => {
          this.destroy();
          throw error;
        },
      );
    }
    return this.request;
  }

  getTexture(key: ClawAssetKey): Texture {
    if (!this.ready || this.disposed) throw new Error('Claw images are not loaded');

    const texture = Assets.get<Texture>(key);
    if (!texture) throw new Error(`Claw image is missing: ${key}`);
    return texture;
  }

  destroy(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.ready = false;
    if (this.request) releaseBundle();
  }
}
