import { describe, expect, it } from 'vitest';

import { TOY_PHYSICS_CONFIG } from '../../../src/mechanics/toy-physics/toyPhysicsConfig';
import {
  constrainBody,
  integrateBody,
  isBodyExposed,
  resolvePileCollisions,
} from '../../../src/mechanics/toy-physics/ToyPhysicsSolver';

import { defaultBounds, makeBody } from './fixtures';

const bounds = defaultBounds();
const dt = 1 / 60;

describe('integrateBody', () => {
  it('applies gravity, horizontal motion, and capped tilt toward rest angle', () => {
    const body = makeBody({ id: 'a', x: 100, vx: 100, vh: 0, restAngle: 0.2, angle: 0 });
    integrateBody(body, 0.1);
    expect(body.vh).toBeCloseTo(-90, 5);
    expect(body.height).toBeCloseTo(bounds.radius - 9, 5);
    expect(body.x).toBeCloseTo(110, 5);
    const tilt = Math.min(
      TOY_PHYSICS_CONFIG.maxMovementTilt,
      100 * TOY_PHYSICS_CONFIG.movementTiltFactor,
    );
    expect(body.angle).toBeCloseTo(
      (0.2 + tilt) * Math.min(1, 0.1 * TOY_PHYSICS_CONFIG.rotationFollowSpeed),
      5,
    );
  });
});

describe('constrainBody boundaries', () => {
  it('bounces off the left edge', () => {
    const body = makeBody({ id: 'a', x: bounds.leftEdge + bounds.radius - 1, vx: -50 });
    expect(constrainBody(body, 'onField', bounds, dt)).toBe('none');
    expect(body.x).toBe(bounds.leftEdge + bounds.radius);
    expect(body.vx).toBeCloseTo(50 * TOY_PHYSICS_CONFIG.bounce, 5);
  });

  it('limits on-field toys before the glass clearance', () => {
    const right = bounds.chuteEdge - bounds.glassClearance;
    const body = makeBody({ id: 'a', x: right + 5, vx: 40 });
    constrainBody(body, 'onField', bounds, dt);
    expect(body.x).toBe(right);
    expect(body.vx).toBeCloseTo(-40 * TOY_PHYSICS_CONFIG.bounce, 5);
  });

  it('allows glass-overlap toys to reach the play-area right edge', () => {
    const right = bounds.rightEdge - bounds.radius;
    const body = makeBody({ id: 'glass', x: right + 3, vx: 10, canOverlapGlass: true });
    constrainBody(body, 'onField', bounds, dt);
    expect(body.x).toBe(right);
  });

  it('returns none when height is still above the floor radius', () => {
    const body = makeBody({ id: 'high', height: bounds.radius + 5, vh: -1 });
    expect(constrainBody(body, 'onField', bounds, dt)).toBe('none');
    expect(body.height).toBe(bounds.radius + 5);
  });
});

describe('constrainBody floor and chute', () => {
  it('settles a falling toy after a soft floor contact', () => {
    const body = makeBody({
      id: 'fall',
      x: 200,
      height: bounds.radius - 0.5,
      vh: 10,
      vx: 30,
    });
    expect(constrainBody(body, 'falling', bounds, dt)).toBe('settled');
    expect(body.height).toBe(bounds.radius);
    expect(body.vh).toBe(0);
    expect(body.vx).toBeCloseTo(30 * Math.pow(TOY_PHYSICS_CONFIG.rollFriction, dt * 60), 5);
  });

  it('bounces vertical velocity when impact speed exceeds the floor threshold', () => {
    const body = makeBody({
      id: 'bounce',
      x: 200,
      height: bounds.radius - 1,
      vh: -40,
    });
    constrainBody(body, 'onField', bounds, dt);
    expect(body.vh).toBeCloseTo(40 * TOY_PHYSICS_CONFIG.bounce, 5);
  });

  it('zeroes horizontal speed in the chute and delivers below exit height', () => {
    const chuteX = bounds.chuteEdge - bounds.radius + 1;
    const body = makeBody({
      id: 'chute',
      x: chuteX,
      height: TOY_PHYSICS_CONFIG.chuteExitHeight - 1,
      vx: 12,
      vh: -2,
    });
    expect(constrainBody(body, 'falling', bounds, dt)).toBe('delivered');
    expect(body.vx).toBe(0);
  });

  it('stays in the chute above the exit height without delivering', () => {
    const body = makeBody({
      id: 'chute-high',
      x: bounds.chuteEdge,
      height: TOY_PHYSICS_CONFIG.chuteExitHeight + 10,
      vx: 5,
    });
    expect(constrainBody(body, 'falling', bounds, dt)).toBe('none');
    expect(body.vx).toBe(0);
  });
});

describe('resolvePileCollisions', () => {
  it('separates overlapping on-field heights along x when depth aligns', () => {
    const lower = makeBody({ id: 'low', x: 100, depth: 50, height: 22 });
    const upper = makeBody({ id: 'high', x: 102, depth: 50, height: 24 });
    const pile = [lower, upper];
    const constrain = (body: typeof lower) => {
      constrainBody(body, 'onField', bounds, dt);
    };
    resolvePileCollisions(pile, bounds.radius, 2, constrain);
    expect(upper.height).toBeGreaterThan(lower.height);
    expect(upper.height - lower.height).toBeGreaterThan(0);
  });
});

describe('isBodyExposed', () => {
  const onField = new Set(['a', 'b', 'c']);

  it('returns true when no higher neighbor blocks the toy', () => {
    const body = makeBody({ id: 'a', x: 100, depth: 100, height: 22 });
    const others = [makeBody({ id: 'b', x: 200, depth: 200, height: 22 })];
    expect(isBodyExposed(body, others, onField, bounds.radius)).toBe(true);
  });

  it('returns false when a higher on-field toy overlaps in plan view', () => {
    const body = makeBody({ id: 'a', x: 100, depth: 100, height: 22 });
    const cover = makeBody({ id: 'b', x: 110, depth: 105, height: 22 + bounds.radius + 1 });
    expect(isBodyExposed(body, [body, cover], onField, bounds.radius)).toBe(false);
  });

  it('ignores toys not available for pickup and self', () => {
    const body = makeBody({ id: 'a', x: 100, depth: 100, height: 22 });
    const grabbedCover = makeBody({ id: 'b', x: 105, depth: 100, height: 100 });
    const pickupIds = new Set(['a']);
    expect(isBodyExposed(body, [body, grabbedCover], pickupIds, bounds.radius)).toBe(true);
  });
});
