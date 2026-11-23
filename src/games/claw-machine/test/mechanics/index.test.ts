import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import {
  ClawRig,
  overlapsAnyToy,
  performDeterministicGrab,
  performGrab,
  resolvePickupTarget,
  ToyField,
  ToyPhysicsWorld,
} from '../../src/mechanics';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

describe('mechanics barrel exports', () => {
  it('exposes core classes and grab helpers', () => {
    const field = new ToyField(gameplay, []);
    const claw = new ClawRig(gameplay);
    const physics = new ToyPhysicsWorld(field);
    expect(field).toBeInstanceOf(ToyField);
    expect(claw).toBeInstanceOf(ClawRig);
    expect(physics).toBeInstanceOf(ToyPhysicsWorld);
    expect(typeof performGrab).toBe('function');
    expect(typeof performDeterministicGrab).toBe('function');
    expect(typeof resolvePickupTarget).toBe('function');
    expect(typeof overlapsAnyToy).toBe('function');
  });
});
