import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ToyField } from '../../src/mechanics/ToyField';
import { ToyPhysicsWorld as MechanicsToyPhysicsWorld } from '../../src/mechanics/ToyPhysicsWorld';
import { ToyPhysicsWorld as InnerToyPhysicsWorld } from '../../src/mechanics/toy-physics/ToyPhysicsWorld';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

describe('ToyPhysicsWorld wrapper', () => {
  it('re-exports the toy-physics implementation unchanged', () => {
    expect(MechanicsToyPhysicsWorld).toBe(InnerToyPhysicsWorld);
  });

  it('constructs against a ToyField and delegates getMotion lookups', () => {
    const field = new ToyField(gameplay, [
      { id: 'toy-a', kind: 'ghost', x: 50, y: 50, state: 'onField' },
    ]);
    const world = new MechanicsToyPhysicsWorld(field, gameplay);
    expect(world.getMotion('toy-a')).toBeDefined();
    expect(world.getMotion('missing')).toBeUndefined();
  });

  it('isExposed returns false for unknown toy ids', () => {
    const field = new ToyField(gameplay, []);
    const world = new MechanicsToyPhysicsWorld(field);
    expect(world.isExposed('ghost')).toBe(false);
  });
});
