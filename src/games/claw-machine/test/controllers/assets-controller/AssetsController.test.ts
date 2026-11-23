import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ClawAssetKey as ClawAssetKeyType } from '../../../src/assets/ClawAssetKey';
import { ClawAssetKey } from '../../../src/assets/ClawAssetKey';
import { AssetsController } from '../../../src/controllers/assets-controller/AssetsController';

const unregisteredAssetKey = 'claw.unknownAsset' as ClawAssetKeyType;

type MockClawAssetLoader = {
  loadAll: ReturnType<typeof vi.fn<() => Promise<void>>>;
  getTexture: ReturnType<typeof vi.fn<(key: ClawAssetKey) => unknown>>;
  destroy: ReturnType<typeof vi.fn<() => void>>;
};

const loaderHarness = vi.hoisted(() => {
  const loaders: MockClawAssetLoader[] = [];

  return {
    loaders,
    reset(): void {
      loaders.length = 0;
    },
    loader(): MockClawAssetLoader {
      const instance = loaders.at(-1);
      if (!instance) throw new Error('Expected a mock ClawAssetLoader instance');
      return instance;
    },
  };
});

vi.mock('../../../src/assets/ClawAssetLoader', () => ({
  ClawAssetLoader: class MockClawAssetLoader {
    loadAll = vi.fn<() => Promise<void>>();
    getTexture = vi.fn<(key: ClawAssetKey) => unknown>();
    destroy = vi.fn<() => void>();

    constructor() {
      loaderHarness.loaders.push(this);
    }
  },
}));

describe('AssetsController (loader harness)', () => {
  beforeEach(() => {
    loaderHarness.reset();
  });

  it('owns a dedicated loader instance per controller', () => {
    new AssetsController();
    new AssetsController();

    expect(loaderHarness.loaders).toHaveLength(2);
    expect(loaderHarness.loaders[0]).not.toBe(loaderHarness.loaders[1]);
  });

  it('delegates loadAll to the loader and resolves on success', async () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    loader.loadAll.mockResolvedValue(undefined);

    await expect(controller.loadAll()).resolves.toBeUndefined();
    expect(loader.loadAll).toHaveBeenCalledOnce();
  });

  it('propagates load failures from the loader', async () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const failure = new Error('bundle failed');
    loader.loadAll.mockRejectedValue(failure);

    await expect(controller.loadAll()).rejects.toBe(failure);
    expect(loader.loadAll).toHaveBeenCalledOnce();
  });

  it('delegates getTexture to the loader with the requested key', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const texture = { label: 'background' };
    loader.getTexture.mockReturnValue(texture);

    expect(controller.getTexture(ClawAssetKey.background)).toBe(texture);
    expect(loader.getTexture).toHaveBeenCalledOnce();
    expect(loader.getTexture).toHaveBeenCalledWith(ClawAssetKey.background);
  });

  it('delegates destroy to the loader', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();

    controller.destroy();

    expect(loader.destroy).toHaveBeenCalledOnce();
  });

  it('reuses the loader promise when loadAll is called repeatedly', async () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    let resolve!: () => void;
    const pending = new Promise<void>((resolvePromise) => {
      resolve = resolvePromise;
    });
    loader.loadAll.mockReturnValue(pending);

    const first = controller.loadAll();
    const second = controller.loadAll();

    expect(loader.loadAll).toHaveBeenCalledTimes(2);
    resolve();
    await expect(Promise.all([first, second])).resolves.toEqual([undefined, undefined]);
  });

  it('calls loader.destroy on every destroy without guarding locally', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();

    controller.destroy();
    controller.destroy();

    expect(loader.destroy).toHaveBeenCalledTimes(2);
  });

  it('forwards use-after-destroy errors from loadAll', async () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const destroyed = new Error('Claw asset loader has been destroyed');
    loader.loadAll.mockRejectedValue(destroyed);

    controller.destroy();

    await expect(controller.loadAll()).rejects.toBe(destroyed);
  });

  it('forwards use-after-destroy errors from getTexture', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const notReady = new Error('Claw images are not loaded');
    loader.getTexture.mockImplementation(() => {
      throw notReady;
    });

    controller.destroy();

    expect(() => controller.getTexture(ClawAssetKey.toyGhost)).toThrow(notReady);
    expect(loader.getTexture).toHaveBeenCalledWith(ClawAssetKey.toyGhost);
  });

  it('forwards missing-texture errors for unregistered keys', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const missing = new Error(`Claw image is missing: ${unregisteredAssetKey}`);
    loader.getTexture.mockImplementation(() => {
      throw missing;
    });

    expect(() => controller.getTexture(unregisteredAssetKey)).toThrow(missing);
    expect(loader.getTexture).toHaveBeenCalledWith(unregisteredAssetKey);
  });

  it('forwards readiness errors from getTexture before load completes', () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    const notReady = new Error('Claw images are not loaded');
    loader.getTexture.mockImplementation(() => {
      throw notReady;
    });

    expect(() => controller.getTexture(ClawAssetKey.glassFront)).toThrow(notReady);
  });

  it('cleans up through destroy after a successful load', async () => {
    const controller = new AssetsController();
    const loader = loaderHarness.loader();
    loader.loadAll.mockResolvedValue(undefined);

    await controller.loadAll();
    controller.destroy();

    expect(loader.loadAll).toHaveBeenCalledOnce();
    expect(loader.destroy).toHaveBeenCalledOnce();
  });
});
