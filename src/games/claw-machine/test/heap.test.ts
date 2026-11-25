import { describe, expect, it } from 'vitest';

import { ClawRig } from '../src/mechanics/ClawRig';
import { performGrab } from '../src/mechanics/performGrab';
import { previewPickupTarget, resolvePickupTarget } from '../src/mechanics/pickupRules';
import {
  constrainBody,
  integrateBody,
  resolvePileCollisions,
} from '../src/mechanics/toy-physics/ToyPhysicsSolver';
import { TOY_PHYSICS_CONFIG } from '../src/mechanics/toy-physics/toyPhysicsConfig';

import {
  HEAP_FRAME_SECONDS,
  advanceFrames,
  advanceUntilPlanOverlapResolved,
  advanceUntilSettled,
  assertNoIllegalPlanOverlap,
  assertPileInvariants,
  beginFall,
  cloneStepSequence,
  createHeap,
  defaultGameplay,
  emptyField,
  findBody,
  gameplayWithFootprintRadius,
  gameplayWithSpawns,
  makeBody,
  overlapCandidatesField,
  physicsBounds,
  seedToy,
  settledPileField,
  singleToyField,
} from './setup/heap';

const dt = HEAP_FRAME_SECONDS;
const bounds = physicsBounds();

describe('heap body store and layout', () => {
  it('creates bodies aligned with field toys and spawn metadata', () => {
    const gameplay = gameplayWithSpawns([
      {
        id: 'toy-a',
        kind: 'ghost',
        x: 0,
        y: 0,
        angle: 0.25,
        initialHeight: 72,
        behindGlass: true,
      },
    ]);
    const ctx = createHeap([seedToy('toy-a', 44, 55)], gameplay);
    expect(findBody(ctx, 'toy-a')).toMatchObject({
      x: 44,
      depth: 55,
      height: 72,
      angle: 0.25,
      canOverlapGlass: true,
    });
    expect(findBody(ctx, 'missing')).toBeUndefined();
  });

  it('seeds an empty custom field while gameplay initial toys stay available separately', () => {
    const empty = emptyField();
    expect(empty.field.listToys()).toHaveLength(0);
    const seeded = createHeap([]);
    expect(seeded.field.listToys()).toHaveLength(0);
    const fromGameplay = createHeap();
    expect(fromGameplay.field.listToys().length).toBeGreaterThan(0);
  });

  it('rejects duplicate toy ids at construction', () => {
    expect(() => createHeap([seedToy('dup'), seedToy('dup')])).toThrow(/duplicate toy id/);
  });
});

describe('heap solver boundaries and settling', () => {
  it('integrates motion and respects floor settlement for falling toys', () => {
    const ctx = singleToyField(200, 200);
    beginFall(ctx, 'solo', 200, 200, 70);
    const frames = advanceUntilSettled(ctx, 'solo');
    expect(frames).toBeLessThan(240);
    expect(ctx.field.getToy('solo')!.state).toBe('onField');
    expect(ctx.world.getMotion('solo')!.height).toBeCloseTo(bounds.radius, 3);
  });

  it('bounces off the left edge and glass clearance on the right', () => {
    const left = makeBody({
      id: 'left',
      x: bounds.leftEdge + bounds.radius - 1,
      vx: -40,
    });
    expect(constrainBody(left, 'onField', bounds, dt)).toBe('none');
    expect(left.x).toBe(bounds.leftEdge + bounds.radius);

    const right = bounds.chuteEdge - bounds.glassClearance;
    const blocked = makeBody({ id: 'right', x: right + 4, vx: 30 });
    constrainBody(blocked, 'onField', bounds, dt);
    expect(blocked.x).toBeLessThanOrEqual(right);
  });

  it('separates pile collisions so upper bodies rise above neighbors', () => {
    const lower = makeBody({ id: 'low', x: 100, depth: 50, height: 22 });
    const upper = makeBody({ id: 'high', x: 101.5, depth: 50, height: 23 });
    const pile = [lower, upper];
    resolvePileCollisions(pile, bounds.radius, 2, (body) => {
      constrainBody(body, 'onField', bounds, dt);
    });
    expect(upper.height).toBeGreaterThan(lower.height);
  });

  it('keeps grabbed and delivered toys out of the physics step', () => {
    const ctx = createHeap([
      seedToy('grabbed'),
      seedToy('delivered', 60, 70),
      seedToy('free', 180, 180),
    ]);
    ctx.field.markGrabbed('grabbed');
    ctx.field.markGrabbed('delivered');
    expect(ctx.field.deliver('delivered').newlyDelivered).toBe(true);

    beginFall(ctx, 'free', 180, 180, 80);
    const grabbedBefore = { ...ctx.field.getToy('grabbed')! };
    const deliveredBefore = { ...ctx.field.getToy('delivered')! };
    const deliveredBodyBefore = { ...findBody(ctx, 'delivered')! };

    advanceFrames(ctx, 60);

    expect(ctx.field.getToy('grabbed')).toMatchObject({
      x: grabbedBefore.x,
      y: grabbedBefore.y,
      state: 'grabbed',
    });
    expect(ctx.field.getToy('delivered')).toMatchObject({
      x: deliveredBefore.x,
      y: deliveredBefore.y,
      state: 'delivered',
    });
    expect(findBody(ctx, 'delivered')).toMatchObject({
      x: deliveredBodyBefore.x,
      depth: deliveredBodyBefore.depth,
      height: deliveredBodyBefore.height,
    });
    expect(ctx.field.toysAvailableForPickup().map((t) => t.id)).not.toContain('delivered');
  });
});

describe('heap frame invariance and pile layouts', () => {
  it('runs canonical layouts through pile invariants', () => {
    assertPileInvariants(singleToyField());
    assertPileInvariants(overlapCandidatesField(), { checkPlanOverlap: false });
    const pile = settledPileField();
    assertNoIllegalPlanOverlap(
      findBody(pile, 'bottom')!,
      findBody(pile, 'top')!,
      pile.bounds.radius,
    );
    advanceFrames(pile, 30);
    assertPileInvariants(pile);
  });

  it('enforces strict solver-aligned overlap rules on the settled canonical pile', () => {
    const pile = settledPileField();
    const bottom = findBody(pile, 'bottom')!;
    const top = findBody(pile, 'top')!;
    assertNoIllegalPlanOverlap(bottom, top, pile.bounds.radius);
    const frames = advanceUntilPlanOverlapResolved(pile);
    expect(frames).toBeLessThanOrEqual(30);
    const onField = pile.bodies
      .values()
      .filter((body) => pile.field.getToy(body.id)?.state === 'onField');
    expect(onField.length).toBeGreaterThan(1);
    for (let i = 0; i < onField.length; i++) {
      for (let j = i + 1; j < onField.length; j++) {
        assertNoIllegalPlanOverlap(onField[i], onField[j], pile.bounds.radius);
      }
    }
    assertPileInvariants(pile);
  });

  it('produces identical field state for repeated step sequences', () => {
    const build = () => singleToyField(175, 175);
    const [left, right] = cloneStepSequence(build, 90);
    expect(left.field.getToy('solo')).toEqual(right.field.getToy('solo'));
    expect(left.world.getMotion('solo')).toEqual(right.world.getMotion('solo'));
  });

  it('exposes top pile toys while burying covered bodies', () => {
    const ctx = settledPileField();
    expect(ctx.world.isExposed('bottom')).toBe(false);
    expect(ctx.world.isExposed('top')).toBe(true);
    assertPileInvariants(ctx);
  });
});

describe('heap pickup selection', () => {
  it('picks the nearest overlapping candidate sorted by distance', () => {
    const center = { x: 200, y: 200 };
    const toys = [
      seedToy('toy-c', 210, 200),
      seedToy('toy-a', 201, 200),
      seedToy('toy-b', 205, 200),
    ];
    const result = previewPickupTarget(center, toys, defaultGameplay);
    expect(result.candidates).toEqual(['toy-a', 'toy-b', 'toy-c']);
    expect(result.toyId).toBe('toy-a');
  });

  it.each([
    { toyRadius: 18, clawRadius: 20 },
    { toyRadius: 24, clawRadius: 22 },
  ])(
    'scales inclusive reach with footprint radii (toy=$toyRadius claw=$clawRadius)',
    ({ toyRadius, clawRadius }) => {
      const gameplay = gameplayWithFootprintRadius(toyRadius, clawRadius);
      const reach = clawRadius + toyRadius;
      const center = { x: 100, y: 100 };
      const edge = seedToy('edge', center.x + reach, center.y);
      expect(previewPickupTarget(center, [edge], gameplay).toyId).toBe('edge');
      const beyond = seedToy('beyond', center.x + reach + 0.05, center.y);
      expect(previewPickupTarget(center, [beyond], gameplay).toyId).toBeNull();
    },
  );

  it('resolves through the claw rig only at grab depth', () => {
    const toys = [seedToy('solo', 120, 260)];
    const shallow = new ClawRig(defaultGameplay, { x: 120, y: 260, z: defaultGameplay.zRange.max });
    expect(resolvePickupTarget(shallow, toys, defaultGameplay)).toEqual({
      toyId: null,
      candidates: [],
    });
    const deep = new ClawRig(defaultGameplay, {
      x: 120,
      y: 260,
      z: defaultGameplay.grabDepthZ,
    });
    expect(resolvePickupTarget(deep, toys, defaultGameplay).toyId).toBe('solo');
  });

  it('excludes delivered toys from pickup consideration', () => {
    const ctx = overlapCandidatesField();
    const claw = new ClawRig(defaultGameplay, {
      x: 200,
      y: 200,
      z: defaultGameplay.grabDepthZ,
    });
    ctx.field.markGrabbed('near-a');
    ctx.field.deliver('near-a');
    const available = ctx.field.toysAvailableForPickup();
    expect(available.map((t) => t.id)).not.toContain('near-a');
    const preview = previewPickupTarget(claw.footprintCenter, available, defaultGameplay);
    expect(preview.toyId).toBe('near-b');
  });
});

describe('heap grab rollback', () => {
  function readyClaw(x: number, y: number): ClawRig {
    const claw = new ClawRig(defaultGameplay, { x, y, z: defaultGameplay.grabDepthZ });
    return claw;
  }

  it('attaches when random favors success and marks the field grabbed', () => {
    const ctx = singleToyField(120, 260);
    const claw = readyClaw(120, 260);
    const result = performGrab(
      claw,
      ctx.field,
      defaultGameplay,
      () => true,
      defaultGameplay.grabDepthZ,
      {
        successChance: 0.5,
        random: () => 0.1,
      },
    );
    expect(result).toMatchObject({ attached: true, toyId: 'solo' });
    expect(ctx.field.getToy('solo')!.state).toBe('grabbed');
  });

  it('leaves toys on the field when random misses', () => {
    const ctx = singleToyField(120, 260);
    const claw = readyClaw(120, 260);
    const result = performGrab(
      claw,
      ctx.field,
      defaultGameplay,
      () => true,
      defaultGameplay.grabDepthZ,
      {
        successChance: 0.5,
        random: () => 0.9,
      },
    );
    expect(result.attached).toBe(false);
    expect(ctx.field.getToy('solo')!.state).toBe('onField');
  });

  it('rolls back field state when the claw cannot attach after a successful pick', () => {
    const ctx = createHeap([seedToy('primary', 120, 260), seedToy('blocker', 125, 265)]);
    const claw = readyClaw(120, 260);
    claw.attachToy('blocker');
    const result = performGrab(
      claw,
      ctx.field,
      defaultGameplay,
      () => true,
      defaultGameplay.grabDepthZ,
      {
        successChance: 1,
        random: () => 0,
      },
    );
    expect(result.attached).toBe(false);
    expect(ctx.field.getToy('primary')!.state).toBe('onField');
  });

  it('rejects grab when the claw is above grab depth', () => {
    const ctx = singleToyField(120, 260);
    const claw = new ClawRig(defaultGameplay, { x: 120, y: 260, z: 50 });
    const result = performGrab(
      claw,
      ctx.field,
      defaultGameplay,
      () => true,
      defaultGameplay.grabDepthZ,
      {
        successChance: 1,
        random: () => 0,
      },
    );
    expect(result).toMatchObject({ attached: false, toyId: null, candidates: [] });
  });
});

describe('heap integration motion', () => {
  it('tilts bodies during horizontal integration', () => {
    const body = makeBody({ id: 'move', vx: 120, vh: 0, restAngle: 0.15, angle: 0 });
    integrateBody(body, 0.05);
    const tilt = Math.min(
      TOY_PHYSICS_CONFIG.maxMovementTilt,
      120 * TOY_PHYSICS_CONFIG.movementTiltFactor,
    );
    expect(body.angle).toBeGreaterThan(0.15);
    expect(body.angle).toBeLessThanOrEqual(0.15 + tilt + 0.01);
  });
});
