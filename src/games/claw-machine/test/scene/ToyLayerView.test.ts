import { beforeEach, describe, expect, it, vi } from 'vitest';

const toyLayerHarness = vi.hoisted(() => {
  const sprites: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    setHighlighted: ReturnType<typeof vi.fn>;
    rotation: number;
    zIndex: number;
    visible: boolean;
    height: number;
    parent: { children: unknown[] } | null;
  }> = [];

  class MockToySprite {
    children: unknown[] = [];
    parent: { children: unknown[] } | null = null;
    position = { set: vi.fn() };
    setHighlighted = vi.fn();
    rotation = 0;
    zIndex = 0;
    visible = true;
    height = 120;
  }

  class Factory extends MockToySprite {
    constructor() {
      super();
      sprites.push(this);
    }
  }

  return { sprites, Factory };
});

vi.mock('../../src/components/toy', () => ({
  ToySprite: toyLayerHarness.Factory,
  TOY_SIZE: 120,
}));

vi.mock('pixi.js', async () => {
  const fakes = await import('./scene-pixi-fakes');
  return {
    Container: fakes.MockContainer,
    Sprite: fakes.MockSprite,
    Graphics: fakes.MockGraphics,
    Rectangle: fakes.MockRectangle,
    Texture: fakes.MockTexture,
    Text: fakes.MockText,
  };
});

import { projectToy } from '../../src/scene/clawProjection';
import { ToyLayerView } from '../../src/scene/ToyLayerView';
import { buildMainSceneTextures, makeToyState } from './scene-fixtures';

describe('ToyLayerView', () => {
  let layer: ToyLayerView;

  beforeEach(() => {
    toyLayerHarness.sprites.length = 0;
    layer = new ToyLayerView(buildMainSceneTextures().toys);
    expect(layer.backLayer.sortableChildren).toBe(true);
    expect(layer.frontLayer.sortableChildren).toBe(true);
  });

  it('creates sprites once and toggles visibility for removed toys', () => {
    const first = makeToyState({ id: 'a' });
    const second = makeToyState({ id: 'b' });

    layer.update([first, second], 0);
    expect(toyLayerHarness.sprites).toHaveLength(2);

    layer.update([first], 0);
    expect(toyLayerHarness.sprites[1]?.visible).toBe(false);
  });

  it('moves toys between back and front layers for glass ordering', () => {
    const behind = makeToyState({ id: 'back', inFrontOfGlass: false });
    const front = makeToyState({ id: 'front', inFrontOfGlass: true });

    layer.update([behind, front], 0);
    const backSprite = toyLayerHarness.sprites[0]!;
    const frontSprite = toyLayerHarness.sprites[1]!;

    expect(layer.backLayer.children).toContain(backSprite);
    expect(layer.frontLayer.children).toContain(frontSprite);

    layer.update([makeToyState({ id: 'back', inFrontOfGlass: true })], 0);
    expect(layer.frontLayer.children).toContain(backSprite);
    expect(layer.backLayer.children).not.toContain(backSprite);
  });

  it('projects positions and applies carried sway, highlight, and depth sorting', () => {
    const carried = makeToyState({
      id: 'c',
      carried: true,
      highlighted: true,
      rotation: 0.5,
      offsetX: 3,
      offsetY: -2,
      y: 90,
      z: 220,
    });

    const carrying = layer.update([carried], 11);
    expect(carrying).toBe(true);

    const sprite = toyLayerHarness.sprites[0]!;
    const projected = projectToy(carried);
    expect(sprite.setHighlighted).toHaveBeenCalledWith(true);
    expect(sprite.rotation).toBe(0.5);
    expect(sprite.zIndex).toBe(90);
    expect(sprite.position.set).toHaveBeenCalledWith(
      projected.x + 11 + 3,
      projected.y + sprite.height / 2 + -2,
    );
  });

  it('skips layout for invisible toys while still tracking ids', () => {
    const hidden = makeToyState({ id: 'hidden', visible: false });
    const visible = makeToyState({ id: 'shown', visible: true });

    const carrying = layer.update([hidden, visible], 0);
    expect(carrying).toBe(false);
    expect(toyLayerHarness.sprites[0]?.position.set).not.toHaveBeenCalled();
    expect(toyLayerHarness.sprites[1]?.position.set).toHaveBeenCalled();
  });
});
