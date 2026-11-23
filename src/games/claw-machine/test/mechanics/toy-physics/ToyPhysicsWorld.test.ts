import { describe, expect, it } from 'vitest';

import { ToyPhysicsWorld } from '../../../src/mechanics/toy-physics/ToyPhysicsWorld';

import { defaultBounds, defaultGameplay, gameplayWithSpawns, makeField, seedToy } from './fixtures';

const dt = 1 / 60;
const bounds = defaultBounds();

describe('ToyPhysicsWorld queries', () => {
  it('returns motion for known toys and undefined for missing ids', () => {
    const field = makeField([seedToy('toy-a', 30, 40)]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    expect(world.getMotion('toy-a')).toEqual({
      height: defaultGameplay.toyFootprintRadius,
      rotation: 0,
    });
    expect(world.getMotion('missing')).toBeUndefined();
  });

  it('isExposed reflects pile height and pickup availability', () => {
    const gameplay = gameplayWithSpawns([
      { id: 'bottom', kind: 'ghost', x: 100, y: 100, angle: 0 },
      { id: 'top', kind: 'ghost', x: 105, y: 102, angle: 0, initialHeight: 66 },
    ]);
    const field = makeField([seedToy('bottom', 100, 100), seedToy('top', 105, 102)]);
    const world = new ToyPhysicsWorld(field, gameplay);
    expect(world.isExposed('bottom')).toBe(false);
    expect(world.isExposed('top')).toBe(true);
    expect(world.isExposed('unknown')).toBe(false);
  });
});

describe('ToyPhysicsWorld release', () => {
  it('fails when the toy is not grabbed or unknown', () => {
    const field = makeField([seedToy('toy-a')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    expect(world.release('toy-a', 50, 50, 40)).toBe(false);
    expect(world.release('missing', 0, 0, 0)).toBe(false);
  });

  it('begins fall, seeds motion, rolls toward the chute, and syncs field x/y', () => {
    const field = makeField([seedToy('toy-a', 10, 20)]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('toy-a');
    expect(world.release('toy-a', 150, 160, 80)).toBe(true);
    expect(field.getToy('toy-a')!.state).toBe('falling');
    const motion = world.getMotion('toy-a')!;
    expect(motion.height).toBe(80);
    expect(motion.rotation).toBe(0);
    expect(field.getToy('toy-a')).toMatchObject({ x: 150, y: 160 });
  });

  it('releases into the chute with zero horizontal roll speed', () => {
    const field = makeField([seedToy('toy-a')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('toy-a');
    const chuteX = bounds.chuteEdge - bounds.radius + 1;
    world.release('toy-a', chuteX, 100, 50);
    const before = world.getMotion('toy-a')!;
    world.step(dt);
    const afterX = field.getToy('toy-a')!.x;
    expect(afterX).toBeCloseTo(chuteX, 5);
    expect(before.rotation).toBe(0);
  });

  it('assigns chute roll speed when released before the chute mouth', () => {
    const field = makeField([seedToy('toy-a')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('toy-a');
    const x = 200;
    world.release('toy-a', x, 100, 50);
    world.step(0.2);
    expect(field.getToy('toy-a')!.x).toBeGreaterThan(x);
    expect(field.getToy('toy-a')!.x).toBeLessThanOrEqual(bounds.chuteEdge - bounds.glassClearance);
  });
});

describe('ToyPhysicsWorld step', () => {
  it('ignores grabbed and delivered toys when integrating', () => {
    const field = makeField([seedToy('grabbed'), seedToy('mover')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('grabbed');
    field.markGrabbed('mover');
    world.release('mover', 120, 120, 120);
    const start = field.getToy('grabbed')!;
    world.step(0.5);
    expect(field.getToy('grabbed')).toMatchObject({ x: start.x, y: start.y });
  });

  it('settles a falling toy onto the floor through repeated steps', () => {
    const field = makeField([seedToy('toy-a')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('toy-a');
    world.release('toy-a', 200, 200, 80);
    for (let i = 0; i < 180; i++) {
      world.step(dt);
      if (field.getToy('toy-a')!.state === 'onField') break;
    }
    expect(field.getToy('toy-a')!.state).toBe('onField');
    expect(world.getMotion('toy-a')!.height).toBe(bounds.radius);
  });

  it('delivers a toy that falls through the chute exit height', () => {
    const field = makeField([seedToy('toy-a')]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    field.markGrabbed('toy-a');
    const chuteX = bounds.chuteEdge - bounds.radius + 2;
    world.release('toy-a', chuteX, 200, -50);
    for (let i = 0; i < 120; i++) {
      world.step(dt);
      if (field.getToy('toy-a')!.state === 'delivered') break;
    }
    expect(field.getToy('toy-a')!.state).toBe('delivered');
    const deliverResult = field.deliver('toy-a');
    expect(deliverResult.newlyDelivered).toBe(false);
  });

  it('produces deterministic positions for identical step sequences', () => {
    const mk = () => {
      const field = makeField([seedToy('toy-a', 180, 180)]);
      const world = new ToyPhysicsWorld(field, defaultGameplay);
      field.markGrabbed('toy-a');
      world.release('toy-a', 180, 180, 66);
      return { field, world };
    };
    const a = mk();
    const b = mk();
    for (let i = 0; i < 90; i++) {
      a.world.step(dt);
      b.world.step(dt);
    }
    expect(a.field.getToy('toy-a')).toEqual(b.field.getToy('toy-a'));
    expect(a.world.getMotion('toy-a')).toEqual(b.world.getMotion('toy-a'));
  });

  it('resolves pile collisions for on-field toys during step', () => {
    const field = makeField([seedToy('a', 100, 100), seedToy('b', 101, 100)]);
    const world = new ToyPhysicsWorld(field, defaultGameplay);
    world.step(0.05);
    const motionA = world.getMotion('a')!;
    const motionB = world.getMotion('b')!;
    expect(motionB.height).toBeGreaterThanOrEqual(motionA.height);
  });
});

describe('ToyPhysicsWorld reconstruction', () => {
  it('re-seeds body store heights from gameplay when constructed again', () => {
    const gameplay = gameplayWithSpawns([
      { id: 'toy-a', kind: 'ghost', x: 0, y: 0, angle: 0, initialHeight: 110 },
    ]);
    const world = new ToyPhysicsWorld(makeField([seedToy('toy-a', 50, 60)]), gameplay);
    expect(world.getMotion('toy-a')!.height).toBe(110);
    const fresh = new ToyPhysicsWorld(makeField([seedToy('toy-a', 70, 80)]), gameplay);
    expect(fresh.getMotion('toy-a')).toEqual({ height: 110, rotation: 0 });
  });
});
