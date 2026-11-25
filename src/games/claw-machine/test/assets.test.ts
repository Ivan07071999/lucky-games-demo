import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClawAssetKey } from '../src/assets/ClawAssetKey';
import { ClawImageAssets } from '../src/assets/ClawImageAssets';

async function importAssetsController() {
  const { AssetsController } =
    await import('../src/controllers/assets-controller/AssetsController');
  return AssetsController;
}

const pixiAssets = vi.hoisted(() => ({
  addBundle: vi.fn(),
  loadBundle: vi.fn(),
  unloadBundle: vi.fn(),
  get: vi.fn(),
}));

vi.mock('pixi.js', () => ({ Assets: pixiAssets }));

const imageFiles = [
  'background/background.png',
  'claw/claw_bronze_pivot-3.png',
  'claw/claw_bronze_rivet-2.png',
  'claw/claw_prong.png',
  'claw/connector.png',
  'claw/hlaw_hub.png',
  'controls/drop_button_base.png',
  'controls/drop_button_cap.png',
  'controls/joystick_gate.png',
  'controls/joystick_lever.png',
  'glass/front_glass.png',
  'glass/glass_front_separate.png',
  'glass/glass_right_separate.png',
  'glass/side_glass_generated.png',
  'machine/cabinet_body.png',
  'machine/rack_1.png',
  'machine/rack_2.png',
  'machine/rack_3.png',
  'machine/rack_4.png',
  'machine/roof.png',
  'shipment/prize_hatch_door.png',
  'shipment/prize_hatch_frame.png',
  'toys/frankenstein.png',
  'toys/ghost.png',
  'toys/skeleton.png',
  'toys/vampire.png',
  'toys/zombie.png',
];

const assetRoot = `${import.meta.env.BASE_URL}claw-assets/`;

beforeEach(() => {
  vi.resetModules();
  for (const mock of Object.values(pixiAssets)) {
    mock.mockReset();
  }
  pixiAssets.loadBundle.mockResolvedValue({});
  pixiAssets.unloadBundle.mockResolvedValue(undefined);
});

describe('claw asset manifest and keys', () => {
  it('keeps stable claw.* aliases with the same cardinality as the manifest', () => {
    const values = Object.values(ClawAssetKey);

    expect(values).toHaveLength(27);
    for (const alias of values) {
      expect(alias).toMatch(/^claw\./);
    }
    expect(new Set(values).size).toBe(values.length);

    const manifestKeys = Object.keys(ClawImageAssets).sort();
    const assetKeys = Object.values(ClawAssetKey).sort();
    expect(manifestKeys).toEqual(assetKeys);
  });

  it('maps every manifest entry to a unique claw-assets URL', () => {
    const registered = Object.values(ClawImageAssets)
      .map((url) => url.split('claw-assets/')[1])
      .sort();

    expect(registered).toEqual(imageFiles.sort());

    const urls = Object.values(ClawImageAssets);
    expect(Object.keys(ClawImageAssets)).toHaveLength(27);
    expect(new Set(urls).size).toBe(27);
    for (const url of urls) {
      expect(url.startsWith(assetRoot)).toBe(true);
    }
  });
});

describe('registerClawAssets', () => {
  it('registers the claw-machine-images bundle with alias and src pairs', async () => {
    const { registerClawAssets, CLAW_IMAGE_BUNDLE } =
      await import('../src/assets/registerClawAssets');

    registerClawAssets();

    expect(CLAW_IMAGE_BUNDLE).toBe('claw-machine-images');
    expect(pixiAssets.addBundle).toHaveBeenCalledOnce();
    expect(pixiAssets.addBundle).toHaveBeenCalledWith(
      CLAW_IMAGE_BUNDLE,
      Object.entries(ClawImageAssets).map(([alias, src]) => ({ alias, src })),
    );
    expect(pixiAssets.addBundle.mock.calls[0]?.[1]).toHaveLength(27);
  });

  it('does not register the bundle twice', async () => {
    const { registerClawAssets } = await import('../src/assets/registerClawAssets');

    registerClawAssets();
    registerClawAssets();

    expect(pixiAssets.addBundle).toHaveBeenCalledOnce();
  });
});

describe('ClawAssetLoader lifecycle', () => {
  it('registers, loads the bundle, and returns textures by key', async () => {
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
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
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');

    const loader = new ClawAssetLoader();
    expect(() => loader.getTexture(ClawAssetKey.background)).toThrow('Claw images are not loaded');
  });

  it('throws when Pixi does not have a registered texture for the key', async () => {
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
    pixiAssets.get.mockReturnValue(undefined);

    const loader = new ClawAssetLoader();
    await loader.loadAll();

    expect(() => loader.getTexture(ClawAssetKey.toyGhost)).toThrow(
      'Claw image is missing: claw.toyGhost',
    );
  });

  it('shares a single bundle load across multiple loader instances', async () => {
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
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
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
    const failure = new Error('network down');
    pixiAssets.loadBundle.mockRejectedValue(failure);

    const loader = new ClawAssetLoader();
    await expect(loader.loadAll()).rejects.toThrow('network down');
    await expect(loader.loadAll()).rejects.toThrow('Claw asset loader has been destroyed');
  });

  it('rejects new loads after destroy and ignores repeated destroy', async () => {
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');

    const loader = new ClawAssetLoader();
    loader.destroy();
    loader.destroy();

    await expect(loader.loadAll()).rejects.toThrow('Claw asset loader has been destroyed');
    expect(pixiAssets.loadBundle).not.toHaveBeenCalled();
  });

  it('releases assets after destroy during an in-flight load', async () => {
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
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
    const { ClawAssetLoader } = await import('../src/assets/ClawAssetLoader');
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

describe('AssetsController with real loader', () => {
  it('loads and resolves textures through the shared Pixi bundle', async () => {
    const texture = { id: 'cabinet' };
    pixiAssets.get.mockReturnValue(texture);

    const AssetsController = await importAssetsController();
    const controller = new AssetsController();
    await controller.loadAll();

    expect(pixiAssets.loadBundle).toHaveBeenCalledWith('claw-machine-images');
    expect(controller.getTexture(ClawAssetKey.cabinetBody)).toBe(texture);
    controller.destroy();
    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());
  });

  it('propagates load failures from the loader pipeline', async () => {
    const failure = new Error('bundle failed');
    pixiAssets.loadBundle.mockRejectedValue(failure);

    const AssetsController = await importAssetsController();
    const controller = new AssetsController();
    await expect(controller.loadAll()).rejects.toBe(failure);
  });

  it('forwards use-after-destroy errors from getTexture', async () => {
    const AssetsController = await importAssetsController();
    const controller = new AssetsController();
    controller.destroy();

    expect(() => controller.getTexture(ClawAssetKey.toyGhost)).toThrow(
      'Claw images are not loaded',
    );
  });

  it('calls destroy on every controller teardown without local guarding', async () => {
    pixiAssets.get.mockReturnValue({ id: 'toy' });

    const AssetsController = await importAssetsController();
    const controller = new AssetsController();
    await controller.loadAll();
    controller.destroy();
    controller.destroy();

    await vi.waitFor(() => expect(pixiAssets.unloadBundle).toHaveBeenCalledOnce());
  });
});
