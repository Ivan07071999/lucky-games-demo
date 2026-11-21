// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig } from './ClawRig';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

describe('ClawRig', () => {
  it('clamps initial position to travel bounds and z range', () => {
    const bounds = gameplay.clawTravelBounds;
    const rig = new ClawRig(gameplay, { x: -500, y: 9_999, z: -10 });
    const pos = rig.snapshot().position;
    expect(pos.x).toBe(bounds.x);
    expect(pos.y).toBe(bounds.y + bounds.height);
    expect(pos.z).toBe(gameplay.zRange.min);
  });

  it('clamps movement to travel bounds', () => {
    const rig = new ClawRig(gameplay, {
      x: gameplay.clawTravelBounds.x,
      y: gameplay.clawTravelBounds.y,
      z: gameplay.zRange.max,
    });
    rig.moveBy(-100, -100);
    expect(rig.snapshot().position.x).toBe(gameplay.clawTravelBounds.x);
    rig.moveBy(10_000, 10_000);
    const pos = rig.snapshot().position;
    expect(pos.x).toBe(gameplay.clawTravelBounds.x + gameplay.clawTravelBounds.width);
    expect(pos.y).toBe(gameplay.clawTravelBounds.y + gameplay.clawTravelBounds.height);
  });
});
