import './pixi-vitest-boundary';
import { describe, expect, it } from 'vitest';
import { MockContainer, MockGraphics, MockSprite, childAt, createTexture } from './pixi-test-utils';
import { TransparentSideGlass } from '../../src/components/transparent-side-glass';

describe('TransparentSideGlass', () => {
  it('mirrors side glass horizontally with polygon opening mask', () => {
    const texture = createTexture(299, 747);
    const glass = new TransparentSideGlass(texture);

    expect(glass).toBeInstanceOf(MockContainer);
    const sprite = childAt<MockSprite>(glass, 0);
    const mask = childAt<MockGraphics>(glass, 1);

    expect(sprite.position.x).toBe(-205);
    expect(sprite.position.y).toBe(-85);
    expect(sprite.width).toBe(299);
    expect(sprite.height).toBe(747);
    expect(sprite.scale.x).toBeLessThan(0);
    expect(sprite.mask).toBe(mask);
    expect(mask.poly).toHaveBeenCalledWith([-295, -410, -155, -410, -155, 248, -295, 130]);
  });
});
