import './pixi-vitest-boundary';
import { describe, expect, it } from 'vitest';
import { MockContainer, MockGraphics, MockSprite, childAt, createTexture } from './pixi-test-utils';
import { GlassMonolith } from '../../src/components/glass-monolith';

describe('GlassMonolith', () => {
  it('builds floor void, front panel, and side overlay with shared scale', () => {
    const textures = {
      front: createTexture(498, 680),
      right: createTexture(170, 760),
    };
    const monolith = new GlassMonolith(textures);

    expect(monolith).toBeInstanceOf(MockContainer);
    expect(monolith.scale.x).toBeCloseTo(0.25);
    expect(monolith.children[0]).toBeInstanceOf(MockGraphics);
    const frontGlass = childAt<MockSprite>(monolith, 1);
    expect(frontGlass.texture).toBe(textures.front);
    expect(frontGlass.width).toBe(498);

    expect(monolith.sideOverlay).toBeInstanceOf(MockContainer);
    expect(monolith.sideOverlay.scale.x).toBeCloseTo(0.25);
    const sideGlass = childAt<MockSprite>(monolith.sideOverlay, 0);
    expect(sideGlass.texture).toBe(textures.right);
    expect(sideGlass.width).toBe(170);
  });
});
