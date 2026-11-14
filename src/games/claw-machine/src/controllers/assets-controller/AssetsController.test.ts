import { beforeEach, describe, expect, it, vi } from 'vitest';

const assets = vi.hoisted(() => ({
  addBundle: vi.fn(),
  loadBundle: vi.fn(),
  unloadBundle: vi.fn(),
  get: vi.fn(),
}));

vi.mock('pixi.js', () => ({ Assets: assets }));

beforeEach(() => {
  vi.resetModules();
  for (const mock of Object.values(assets)) mock.mockReset();
  assets.loadBundle.mockResolvedValue({});
  assets.unloadBundle.mockResolvedValue(undefined);
});

describe('AssetsController', () => {
  it('loads the claw bundle and provides its textures by key', async () => {
    const { AssetsController } = await import('./AssetsController');
    const { ClawAssetKey } = await import('../../assets/ClawAssetKey');
    const texture = { id: 'texture' };
    assets.get.mockReturnValue(texture);

    const controller = new AssetsController();
    await controller.loadAll();

    expect(assets.addBundle).toHaveBeenCalledOnce();
    expect(assets.addBundle.mock.calls[0]?.[1]).toHaveLength(11);
    expect(assets.loadBundle).toHaveBeenCalledWith('claw-machine-images');
    expect(controller.getTexture(ClawAssetKey.prizeChute)).toBe(texture);
    expect(assets.get).toHaveBeenCalledWith(ClawAssetKey.prizeChute);

    controller.destroy();
    await vi.waitFor(() => expect(assets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('does not unload textures while another instance uses them', async () => {
    const { AssetsController } = await import('./AssetsController');
    const first = new AssetsController();
    const second = new AssetsController();

    await Promise.all([first.loadAll(), second.loadAll()]);
    expect(assets.loadBundle).toHaveBeenCalledOnce();

    first.destroy();
    expect(assets.unloadBundle).not.toHaveBeenCalled();

    second.destroy();
    await vi.waitFor(() => expect(assets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('releases assets after a game stops during loading', async () => {
    const { AssetsController } = await import('./AssetsController');
    let finishLoading!: (value: object) => void;
    assets.loadBundle.mockReturnValue(new Promise((resolve) => (finishLoading = resolve)));

    const controller = new AssetsController();
    const loading = controller.loadAll();
    controller.destroy();
    finishLoading({});

    await expect(loading).rejects.toThrow('destroyed');
    await vi.waitFor(() => expect(assets.unloadBundle).toHaveBeenCalledOnce());
  });
});
