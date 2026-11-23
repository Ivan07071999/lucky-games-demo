import { describe, expect, it, vi } from 'vitest';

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

import { MockGraphics } from './scene-pixi-fakes';
import { ToyFloorOutline } from '../../src/scene/ToyFloorOutline';

describe('ToyFloorOutline', () => {
  it('extends Graphics and strokes the floor polygon on construction', () => {
    const outline = new ToyFloorOutline();
    expect(outline).toBeInstanceOf(MockGraphics);
    expect(outline.poly).toHaveBeenCalledWith([
      -240, 180, 225, 170, 250, 194, 140, 194, 175, 237, -120, 250,
    ]);
    expect(outline.stroke).toHaveBeenCalledWith({
      color: 0xffffff,
      width: 2,
      alpha: 0.9,
    });
  });
});
