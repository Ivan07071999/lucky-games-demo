import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it } from 'vitest';
import { MockSprite, createTexture } from './pixi-test-utils';
import { PrizeHatchDoor } from '../../src/components/prize-hatch-door';

describe('PrizeHatchDoor', () => {
  let door: PrizeHatchDoor;
  const texture = createTexture(244, 146);

  beforeEach(() => {
    door = new PrizeHatchDoor(texture);
  });

  it('anchors at top center and fits hatch dimensions from texture', () => {
    expect(door).toBeInstanceOf(MockSprite);
    expect(door.anchor.x).toBe(0.5);
    expect(door.anchor.y).toBe(0);
    expect(door.position.y).toBe(-70);
    expect(door.scale.y).toBeCloseTo((76 - -70) / texture.height);
    expect(door.scale.x).toBeCloseTo((122 * 2) / texture.width);
  });

  it('setOpen foreshortens vertical scale while resetting transform', () => {
    door.rotation = 0.5;
    door.position.x = 12;
    door.setOpen(0.5);
    expect(door.position.x).toBe(0);
    expect(door.position.y).toBe(-70);
    expect(door.rotation).toBe(0);
    const closedScaleY = ((76 - -70) / texture.height) * 1;
    const halfOpenScaleY = ((76 - -70) / texture.height) * (1 - 0.82 * 0.5);
    door.setOpen(0);
    const fullyClosed = door.scale.y;
    door.setOpen(0.5);
    expect(door.scale.y).toBeCloseTo(halfOpenScaleY);
    door.setOpen(1);
    expect(door.scale.y).toBeLessThan(fullyClosed);
    expect(door.scale.y).toBeCloseTo(((76 - -70) / texture.height) * 0.18);
    door.setOpen(0);
    expect(door.scale.y).toBeCloseTo(closedScaleY);
  });
});
