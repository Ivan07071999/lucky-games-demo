import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { TOY_SIZE } from '../../src/components/toy';
import {
  calculateToyReleaseHeight,
  projectClaw,
  projectFloorPoint,
  projectSwayX,
  projectToy,
} from '../../src/scene/clawProjection';
import { makeClawState, makeToyState } from './scene-fixtures';

const { clawHome, playArea, zRange, toyFootprintRadius } = CLAW_MACHINE_CONFIG.gameplay;

describe('projectSwayX', () => {
  it('scales horizontal sway by the scene horizontal factor', () => {
    expect(projectSwayX(10)).toBeCloseTo(8.5);
    expect(projectSwayX(0)).toBe(0);
    expect(projectSwayX(-20)).toBeCloseTo(-17);
  });
});

describe('projectFloorPoint', () => {
  it('maps play-area x relative to claw home with horizontal scaling', () => {
    const center = projectFloorPoint(clawHome.x, 0);
    expect(center.x).toBe(0);
    expect(projectFloorPoint(clawHome.x + 100, 0).x).toBeCloseTo(85);
  });

  it('interpolates floor depth between back and front Y across play height', () => {
    expect(projectFloorPoint(0, 0).y).toBe(155);
    expect(projectFloorPoint(0, playArea.height).y).toBe(230);
    expect(projectFloorPoint(0, playArea.height / 2).y).toBeCloseTo(192.5);
  });

  it('clamps depth when y is outside play area', () => {
    expect(projectFloorPoint(0, -50).y).toBe(155);
    expect(projectFloorPoint(0, playArea.height + 100).y).toBe(230);
  });
});

describe('projectClaw', () => {
  it('places claw at home elevation when z is fully raised', () => {
    const atMax = projectClaw(makeClawState({ z: zRange.max }));
    expect(atMax.x).toBe(0);
    expect(atMax.y).toBe(-320);
  });

  it('lowers claw along descent distance when z reaches minimum', () => {
    const atMin = projectClaw(makeClawState({ z: zRange.min }));
    expect(atMin.y).toBe(-320 + 420);
  });

  it('applies depth scaling from claw home on the y axis', () => {
    const deeper = projectClaw(makeClawState({ y: clawHome.y + 100, z: zRange.max }));
    const home = projectClaw(makeClawState({ y: clawHome.y, z: zRange.max }));
    expect(deeper.y - home.y).toBeCloseTo(35);
  });
});

describe('projectToy', () => {
  it('offsets carried toys below the projected claw grip point', () => {
    const motion = { x: 240, y: 240, z: 220 };
    const claw = projectClaw(motion);
    const carried = projectToy(makeToyState({ ...motion, carried: true }));
    expect(carried.x).toBeCloseTo(claw.x);
    expect(carried.y).toBeCloseTo(claw.y + 50);
  });

  it('lifts resting toys above the floor by scaled height above footprint', () => {
    const onFloor = projectToy(makeToyState({ height: toyFootprintRadius }));
    const elevated = projectToy(
      makeToyState({ height: toyFootprintRadius + 40, y: playArea.height / 2 }),
    );
    expect(elevated.y).toBeLessThan(onFloor.y);
    expect(onFloor.y - elevated.y).toBeCloseTo(40 * 1.15);
  });

  it('never lifts below the floor when height is below footprint radius', () => {
    const floor = projectFloorPoint(240, 120);
    const sunken = projectToy(makeToyState({ height: 0, y: 120, x: 240 }));
    expect(sunken.y).toBeCloseTo(floor.y);
  });
});

describe('calculateToyReleaseHeight', () => {
  it('never returns less than toy footprint radius', () => {
    const height = calculateToyReleaseHeight(
      makeClawState({ z: zRange.max, x: clawHome.x, y: clawHome.y }),
    );
    expect(height).toBeGreaterThanOrEqual(toyFootprintRadius);
  });

  it('increases when claw is higher above the floor contact point', () => {
    const low = calculateToyReleaseHeight(makeClawState({ z: zRange.min }));
    const high = calculateToyReleaseHeight(makeClawState({ z: zRange.max }));
    expect(high).toBeGreaterThan(low);
  });

  it('matches manual release math at claw home with full descent', () => {
    const claw = projectClaw(makeClawState({ z: zRange.min }));
    const floor = projectFloorPoint(clawHome.x, clawHome.y);
    const carriedBottom = claw.y + 50 + TOY_SIZE / 2;
    const expected = toyFootprintRadius + (floor.y - carriedBottom) / 1.15;
    expect(calculateToyReleaseHeight(makeClawState({ z: zRange.min }))).toBeCloseTo(
      Math.max(toyFootprintRadius, expected),
    );
  });
});
