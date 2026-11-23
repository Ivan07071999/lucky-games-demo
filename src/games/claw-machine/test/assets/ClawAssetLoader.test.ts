import { beforeEach, describe, expect, it, vi } from 'vitest';

const pixiAssets = vi.hoisted(() => ({
  addBundle: vi.fn(),
  loadBundle: vi.fn(),
  unloadBundle: vi.fn(),
  get: vi.fn(),
}));

vi.mock('pixi.js', () => ({ Assets: pixiAssets }));

beforeEach(() => {
  vi.resetModules();
  for (const mock of Object.values(pixiAssets)) mock.mockReset();
  pixiAssets.loadBundle.mockResolvedValue({});
  pixiAssets.unloadBundle.mockResolvedValue(undefined);
});

describe('ClawAssetLoader', () => {
  it('registers, loads the bundle, and returns textures by key', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    const { ClawAssetKey } = await import('../../src/assets/ClawAssetKey');
    const texture = { id: 'background-texture' };
    pixiAssets.get.mockReturnValue(texture);

    const loader = new ClawAssetLoader();
    await loader.loadAll();

    expect(pixiAssets.addBundle).toHaveBeenCalledOnce();
    expect(pixiAssets.loadBundle).toHaveBeenCalledWith('claw-machine-images');
    expect(loader.getTexture(ClawAssetKey.background)).toBe(texture);
    expect(pixiAssets.get).toHaveBeenCalledWith(ClawAssetKey.background);

    loader.destroy();
    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('rejects texture access before load completes', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    const { ClawAssetKey } = await import('../../src/assets/ClawAssetKey');

    const loader = new ClawAssetLoader();
    expect(() => loader.getTexture(ClawAssetKey.background)).toThrow('Claw images are not loaded');
  });

  it('throws when Pixi does not have a registered texture for the key', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    const { ClawAssetKey } = await import('../../src/assets/ClawAssetKey');
    pixiAssets.get.mockReturnValue(undefined);

    const loader = new ClawAssetLoader();
    await loader.loadAll();

    expect(() => loader.getTexture(ClawAssetKey.toyGhost)).toThrow(
      'Claw image is missing: claw.toyGhost',
    );
  });

  it('shares a single bundle load across multiple loader instances', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    const first = new ClawAssetLoader();
    const second = new ClawAssetLoader();

    await Promise.all([first.loadAll(), second.loadAll()]);
    expect(pixiAssets.loadBundle).toHaveBeenCalledOnce();

    first.destroy();
    expect(pixiAssets.unloadBundle).not.toHaveBeenCalled();

    second.destroy();
    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('propagates bundle load failures and tears down the loader', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    const failure = new Error('network down');
    pixiAssets.loadBundle.mockRejectedValue(failure);

    const loader = new ClawAssetLoader();
    await expect(loader.loadAll()).rejects.toThrow('network down');
    await expect(loader.loadAll()).rejects.toThrow('Claw asset loader has been destroyed');
  });

  it('rejects new loads after destroy and ignores repeated destroy', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');

    const loader = new ClawAssetLoader();
    loader.destroy();
    loader.destroy();

    await expect(loader.loadAll()).rejects.toThrow('Claw asset loader has been destroyed');
    expect(pixiAssets.loadBundle).not.toHaveBeenCalled();
  });

  it('releases assets after destroy during an in-flight load', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    let finishLoading!: (value: object) => void;
    pixiAssets.loadBundle.mockReturnValue(new Promise((resolve) => (finishLoading = resolve)));

    const loader = new ClawAssetLoader();
    const loading = loader.loadAll();
    loader.destroy();
    finishLoading({});

    await expect(loading).rejects.toThrow('destroyed');
    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('clears pending unload state when bundle unload fails', async () => {
    const { ClawAssetLoader } = await import('../../src/assets/ClawAssetLoader');
    pixiAssets.unloadBundle.mockRejectedValue(new Error('unload failed'));

    const loader = new ClawAssetLoader();
    await loader.loadAll();
    loader.destroy();

    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());

    const second = new ClawAssetLoader();
    await second.loadAll();
    expect(pixiAssets.loadBundle).toHaveBeenCalledTimes(2);

    second.destroy();
  });
});
