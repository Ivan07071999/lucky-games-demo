import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { ClawGrabService } from '../../../src/controllers/claw-controller/ClawGrabService';
import { ClawRig } from '../../../src/mechanics/ClawRig';
import type { Toy } from '../../../src/mechanics/ToyField';
import { ToyField } from '../../../src/mechanics/ToyField';
import { ToyPhysicsWorld } from '../../../src/mechanics/ToyPhysicsWorld';

function fieldWithToy(toy: Toy): ToyField {
  return new ToyField(CLAW_MACHINE_CONFIG.gameplay, [toy]);
}

describe('ClawGrabService (harness)', () => {
  it('reset restores default grab depth and clears guaranteed retry', () => {
    const rig = new ClawRig();
    const field = new ToyField();
    const physics = new ToyPhysicsWorld(field);
    const grab = new ClawGrabService(rig, field, physics, () => 1);

    grab.tryGrab();
    grab.reset();
    expect(grab.prepareGrabDepth()).toBe(CLAW_MACHINE_CONFIG.gameplay.grabDepthZ);
  });

  it('findPickupTargetId resolves overlapping on-field toys', () => {
    const toy: Toy = { id: 'g1', kind: 'ghost', x: 240, y: 200, state: 'onField' };
    const field = fieldWithToy(toy);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: toy.x, y: toy.y, z: 100 });
    const grab = new ClawGrabService(rig, field, physics, () => 0);

    expect(grab.findPickupTargetId(rig.snapshot().position, [toy])).toBe(toy.id);
    expect(
      grab.findPickupTargetId(rig.snapshot().position, [{ ...toy, state: 'grabbed' }]),
    ).toBeNull();
  });

  it('prepareGrabDepth clamps to z range using target height', () => {
    const toy: Toy = { id: 'g2', kind: 'ghost', x: 240, y: 200, state: 'onField' };
    const field = fieldWithToy(toy);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: toy.x, y: toy.y, z: 0 });
    rig.setZ(0);
    const grab = new ClawGrabService(rig, field, physics, () => 0);

    const depth = grab.prepareGrabDepth();
    const { min, max } = CLAW_MACHINE_CONFIG.gameplay.zRange;
    expect(depth).toBeGreaterThanOrEqual(min);
    expect(depth).toBeLessThanOrEqual(max);
  });

  it('tryGrab attaches when random is below success chance', () => {
    const toy: Toy = { id: 'g3', kind: 'ghost', x: 240, y: 200, state: 'onField' };
    const field = fieldWithToy(toy);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: toy.x, y: toy.y, z: 0 });
    rig.setZ(0);
    rig.close();
    const grab = new ClawGrabService(rig, field, physics, () => 0);

    grab.prepareGrabDepth();
    const result = grab.tryGrab();

    expect(result.attached).toBe(true);
    expect(rig.snapshot().carriedToyId).toBe(toy.id);
    expect(field.getToy(toy.id)?.state).toBe('grabbed');
  });

  it('tryGrab misses and sets guaranteed retry for the top candidate', () => {
    const toy: Toy = { id: 'g4', kind: 'ghost', x: 240, y: 200, state: 'onField' };
    const field = fieldWithToy(toy);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: toy.x, y: toy.y, z: 0 });
    rig.setZ(0);
    rig.close();
    const grab = new ClawGrabService(rig, field, physics, () => 0.99);

    grab.prepareGrabDepth();
    const first = grab.tryGrab();
    expect(first.attached).toBe(false);
    expect(first.candidates).toContain(toy.id);

    const second = grab.tryGrab();
    expect(second.attached).toBe(true);
  });

  it('tryGrab returns empty result when no toy overlaps', () => {
    const toy: Toy = { id: 'g5', kind: 'ghost', x: 50, y: 50, state: 'onField' };
    const field = fieldWithToy(toy);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: 400, y: 300, z: 0 });
    rig.setZ(0);
    const grab = new ClawGrabService(rig, field, physics, () => 0);

    const result = grab.tryGrab();
    expect(result.attached).toBe(false);
    expect(result.toyId).toBeNull();
  });
});
