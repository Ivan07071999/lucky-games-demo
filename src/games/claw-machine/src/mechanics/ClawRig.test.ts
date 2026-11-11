// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig } from './ClawRig';
import { ToyField } from './ToyField';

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

  it('resetToHome refuses when carrying without mutating ToyField', () => {
    const field = new ToyField(gameplay, [
      { id: 'toy-a', kind: 'sphere', x: 120, y: 260, state: 'onField' },
    ]);
    const rig = new ClawRig(gameplay);
    field.markGrabbed('toy-a');
    rig.attachToy('toy-a');

    const result = rig.resetToHome();
    expect(result).toEqual({ ok: false, reason: 'carrying_toy' });
    expect(rig.snapshot().carriedToyId).toBe('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('grabbed');

    rig.abortCarryAndResetToHome(field);
    expect(rig.snapshot().carriedToyId).toBeNull();
    expect(field.getToy('toy-a')!.state).toBe('onField');
    expect(rig.resetToHome()).toEqual({ ok: true });
  });
});
