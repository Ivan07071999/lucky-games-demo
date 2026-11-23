import { beforeEach, describe, expect, it, vi } from 'vitest';

const pixiAssets = vi.hoisted(() => ({
  addBundle: vi.fn(),
}));

vi.mock('pixi.js', () => ({ Assets: pixiAssets }));

beforeEach(() => {
  vi.resetModules();
  pixiAssets.addBundle.mockReset();
});

describe('registerClawAssets', () => {
  it('adds the claw-machine-images bundle with alias and src pairs', async () => {
    const { registerClawAssets, CLAW_IMAGE_BUNDLE } =
      await import('../../src/assets/registerClawAssets');
    const { ClawImageAssets } = await import('../../src/assets/ClawImageAssets');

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
    const { registerClawAssets } = await import('../../src/assets/registerClawAssets');

    registerClawAssets();
    registerClawAssets();

    expect(pixiAssets.addBundle).toHaveBeenCalledOnce();
  });
});
