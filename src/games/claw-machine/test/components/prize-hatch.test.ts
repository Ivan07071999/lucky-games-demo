import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ToyKind } from '../../src/config';
import type { Texture } from 'pixi.js';
import {
  EMPTY_TEXTURE,
  MockContainer,
  MockSprite,
  asMockTexture,
  childAt,
  createTexture,
} from './pixi-test-utils';
import { PrizeHatch, PRIZE_FLOOR_BOUNDS } from '../../src/components/prize-hatch';

const toyKinds: ToyKind[] = ['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie'];

function toyTextures(): Record<ToyKind, Texture> {
  return Object.fromEntries(toyKinds.map((kind) => [kind, createTexture(120, 120)])) as Record<
    ToyKind,
    Texture
  >;
}

describe('PrizeHatch', () => {
  let hatch: PrizeHatch;

  beforeEach(() => {
    hatch = new PrizeHatch(
      {
        frame: createTexture(164, 118, {
          frame: { x: 0, y: 0, width: 164, height: 118 },
        }),
        door: createTexture(244, 146),
      },
      toyTextures(),
    );
  });

  it('composes frame, prize sprite, floor pile, cropped top frame, and door', () => {
    expect(hatch).toBeInstanceOf(MockContainer);
    expect(hatch.children.length).toBeGreaterThanOrEqual(5);
    const prize = childAt<MockSprite>(hatch, 1);
    expect(prize.visible).toBe(false);
    const floor = childAt<MockContainer>(hatch, 2);
    expect(floor.sortableChildren).toBe(true);
  });

  it('showPrize binds toy texture and resets progress', () => {
    hatch.showPrize('ghost');
    const prize = childAt<MockSprite>(hatch, 1);
    expect(prize.visible).toBe(true);
    expect(prize.alpha).toBe(0);
    expect(prize.texture.width).toBe(120);
  });

  it('setProgress reveals prize, animates to floor, and settles into pile at completion', () => {
    hatch.showPrize('zombie');
    const floor = childAt<MockContainer>(hatch, 2);
    hatch.setProgress(0.5);
    const prize = childAt<MockSprite>(hatch, 1);
    expect(prize.alpha).toBe(1);
    hatch.setProgress(1);
    expect(floor.children).toHaveLength(1);
    expect(prize.visible).toBe(false);
    const settled = childAt<MockSprite>(floor, 0);
    expect(settled.zIndex).toBe(settled.y);
  });

  it('reset clears floor prizes and hides active prize', () => {
    hatch.showPrize('vampire');
    hatch.setProgress(1);
    const floor = childAt<MockContainer>(hatch, 2);
    expect(floor.children).toHaveLength(1);
    hatch.reset();
    expect(floor.children).toHaveLength(0);
    const prize = childAt<MockSprite>(hatch, 1);
    expect(prize.visible).toBe(false);
  });

  it('destroy swaps top frame to EMPTY and disposes cropped texture', () => {
    const topFrame = childAt<MockSprite>(hatch, 3);
    const cropped = asMockTexture(topFrame.texture);
    hatch.destroy();
    expect(topFrame.texture).toBe(EMPTY_TEXTURE);
    expect(cropped.destroy).toHaveBeenCalledWith(false);
  });

  it('exports floor bounds derived from pile layout', () => {
    expect(PRIZE_FLOOR_BOUNDS.right).toBeCloseTo(338);
    expect(PRIZE_FLOOR_BOUNDS.bottom).toBeCloseTo(310);
  });
});
