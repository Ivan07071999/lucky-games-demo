import './pixi-vitest-boundary';
import { describe, expect, it } from 'vitest';
import { MockContainer, MockGraphics, MockSprite, childAt, createTexture } from './pixi-test-utils';
import { FrontGlass } from '../../src/components/front-glass';

describe('FrontGlass', () => {
  it('positions scaled glass sprite with rectangular opening mask', () => {
    const texture = createTexture(800, 900);
    const glass = new FrontGlass(texture);

    expect(glass).toBeInstanceOf(MockContainer);
    const sprite = childAt<MockSprite>(glass, 0);
    const mask = childAt<MockGraphics>(glass, 1);

    expect(sprite.texture).toBe(texture);
    expect(sprite.anchor.x).toBe(0.5);
    expect(sprite.anchor.y).toBe(0.5);
    expect(sprite.position.x).toBe(64);
    expect(sprite.position.y).toBe(-46);
    expect(sprite.width).toBe(600);
    expect(sprite.height).toBe(884);
    expect(sprite.mask).toBe(mask);
    expect(mask.rect).toHaveBeenCalledWith(-155, -480, 435, 700);
  });
});
