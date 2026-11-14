// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CLAW_MACHINE_CONFIG } from '../config';
import { ClawRig } from './ClawRig';
import { performDeterministicGrab } from './performGrab';
import { resolvePickupTarget } from './pickupRules';
import { ToyField, type Toy } from './ToyField';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

function toy(id: string, x: number, y: number): Toy {
  return { id, kind: 'sphere', x, y, state: 'onField' };
}

describe('pickupRules', () => {
  it('can reach a toy from the initial position after descending', () => {
    const claw = new ClawRig(gameplay);
    claw.setZ(gameplay.grabDepthZ);
    const field = new ToyField(gameplay);

    expect(
      resolvePickupTarget(claw, field.toysAvailableForPickup(), gameplay).toyId,
    ).not.toBeNull();
  });

  it('returns the same target for the same claw and toys', () => {
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 0 });
    const toys = [toy('toy-a', 120, 260), toy('toy-b', 122, 262)];
    const first = resolvePickupTarget(claw, toys, gameplay);
    const second = resolvePickupTarget(claw, toys, gameplay);
    expect(second).toEqual(first);
    expect(first.toyId).toBe('toy-a');
  });

  it('breaks ties by stable id when distance is equal', () => {
    const claw = new ClawRig(gameplay, { x: 200, y: 250, z: 0 });
    const toys = [toy('toy-z', 200, 250), toy('toy-a', 200, 250)];
    const result = resolvePickupTarget(claw, toys, gameplay);
    expect(result.toyId).toBe('toy-a');
  });

  it('does not pick when claw is above grab depth', () => {
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 50 });
    const toys = [toy('toy-a', 120, 260)];
    expect(resolvePickupTarget(claw, toys, gameplay).toyId).toBeNull();
  });

  it('ignores delivered toys via ToyField availability', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    field.markGrabbed('toy-a');
    field.deliver('toy-a');
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 0 });
    expect(resolvePickupTarget(claw, field.toysAvailableForPickup(), gameplay).toyId).toBeNull();
  });
});

describe('performDeterministicGrab', () => {
  it('delivered prize is counted once', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 0 });
    performDeterministicGrab(claw, field, gameplay);
    const first = field.deliver('toy-a');
    const second = field.deliver('toy-a');
    expect(first.newlyDelivered).toBe(true);
    expect(second.newlyDelivered).toBe(false);
    expect(field.deliveredCount()).toBe(1);
  });

  it('allows only one carried toy', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260), toy('toy-b', 125, 265)]);
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 0 });
    const first = performDeterministicGrab(claw, field, gameplay);
    claw.setPosition(125, 265);
    const second = performDeterministicGrab(claw, field, gameplay);
    expect(first.attached).toBe(true);
    expect(second.attached).toBe(false);
    expect(claw.snapshot().carriedToyId).toBe('toy-a');
  });
});
