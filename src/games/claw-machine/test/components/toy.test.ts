import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it } from 'vitest';
import { MockSprite, createTexture } from './pixi-test-utils';
import { TOY_SIZE, ToySprite } from '../../src/components/toy';

describe('ToySprite', () => {
  let toy: ToySprite;

  beforeEach(() => {
    toy = new ToySprite(createTexture(200, 240));
  });

  it('anchors at foot center and normalizes scale to TOY_SIZE', () => {
    expect(toy).toBeInstanceOf(MockSprite);
    expect(toy.anchor.x).toBe(0.5);
    expect(toy.anchor.y).toBe(1);
    expect(toy.scale.x).toBeCloseTo(TOY_SIZE / 240);
    expect(toy.scale.y).toBeCloseTo(TOY_SIZE / 240);
  });

  it('setHighlighted applies warm tint and slight scale boost', () => {
    const baseScale = toy.scale.x;
    toy.setHighlighted(true);
    expect(toy.tint).toBe(0xffe79b);
    expect(toy.scale.x).toBeCloseTo(baseScale * 1.08);
    toy.setHighlighted(false);
    expect(toy.tint).toBe(0xffffff);
    expect(toy.scale.x).toBeCloseTo(baseScale);
  });
});
