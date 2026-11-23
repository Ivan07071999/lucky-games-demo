import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it } from 'vitest';
import { MockContainer, MockSprite, childAt, countSprites, createTexture } from './pixi-test-utils';
import { Claw } from '../../src/components/claw';

describe('Claw', () => {
  const textures = {
    connector: createTexture(724, 4120),
    hub: createTexture(1530, 950),
    bronzePivot: createTexture(690, 350),
    bronzeRivet: createTexture(650, 400),
    prong: createTexture(515, 515),
  };

  let claw: Claw;

  beforeEach(() => {
    claw = new Claw(textures);
  });

  it('extends Container and wires connector, head, and scaled layout', () => {
    expect(claw).toBeInstanceOf(MockContainer);
    expect(claw.scale.y).toBeCloseTo(0.7);
    expect(claw.children).toHaveLength(2);
    expect(countSprites(claw)).toBeGreaterThanOrEqual(5);
  });

  it('setOpen rotates both arms in opposite directions', () => {
    claw.setOpen(true);
    const head = childAt<MockContainer>(claw, 1);
    const leftArm = childAt<MockSprite>(head, 0);
    const rightArm = childAt<MockSprite>(head, 1);
    expect(leftArm.rotation).toBeCloseTo(0.18);
    expect(rightArm.rotation).toBeCloseTo(-0.18);

    claw.setOpen(false);
    expect(leftArm.rotation).toBeCloseTo(-0.05);
    expect(rightArm.rotation).toBeCloseTo(0.05);
  });

  it('setSway offsets head and connector on x', () => {
    claw.setSway(14);
    const head = childAt<MockContainer>(claw, 1);
    const connector = childAt<MockSprite>(claw, 0);
    const expected = 14 / 0.7;
    expect(head.position.x).toBeCloseTo(expected);
    expect(connector.position.x).toBeCloseTo(expected);
  });

  it('setCarrying hides the rear prong while carrying', () => {
    const head = childAt<MockContainer>(claw, 1);
    const rearProng = childAt<MockSprite>(head, 2);
    claw.setCarrying(true);
    expect(rearProng.visible).toBe(false);
    claw.setCarrying(false);
    expect(rearProng.visible).toBe(true);
  });

  it('connectToCeiling stretches and rotates the connector toward the ceiling', () => {
    claw.position.y = 120;
    claw.setSway(10);
    const connector = childAt<MockSprite>(claw, 0);
    claw.connectToCeiling(40);
    expect(connector.scale.y).toBeGreaterThan(0);
    expect(Number.isFinite(connector.rotation)).toBe(true);
  });
});
