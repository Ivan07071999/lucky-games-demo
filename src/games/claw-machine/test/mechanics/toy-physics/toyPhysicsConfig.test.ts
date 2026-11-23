import { describe, expect, it } from 'vitest';

import { TOY_PHYSICS_CONFIG } from '../../../src/mechanics/toy-physics/toyPhysicsConfig';

describe('TOY_PHYSICS_CONFIG', () => {
  it('exposes stable scalar invariants used by the solver', () => {
    expect(TOY_PHYSICS_CONFIG.gravity).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.bounce).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.bounce).toBeLessThan(1);
    expect(TOY_PHYSICS_CONFIG.rollFriction).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.rollFriction).toBeLessThanOrEqual(1);
    expect(TOY_PHYSICS_CONFIG.chuteRollSpeed).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.chuteExitHeight).toBeLessThan(0);
    expect(TOY_PHYSICS_CONFIG.collisionIterations).toBeGreaterThanOrEqual(1);
    expect(TOY_PHYSICS_CONFIG.maxMovementTilt).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.movementTiltFactor).toBeGreaterThan(0);
    expect(TOY_PHYSICS_CONFIG.rotationFollowSpeed).toBeGreaterThan(0);
  });

  it('is frozen at the values the claw-machine pile simulation expects', () => {
    expect(TOY_PHYSICS_CONFIG).toEqual({
      gravity: 900,
      bounce: 0.18,
      rollFriction: 0.96,
      chuteRollSpeed: 75,
      chuteExitHeight: -105,
      collisionIterations: 3,
      maxMovementTilt: 0.25,
      movementTiltFactor: 0.004,
      rotationFollowSpeed: 8,
    });
  });
});
