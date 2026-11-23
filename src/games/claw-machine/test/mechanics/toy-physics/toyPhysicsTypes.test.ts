import { describe, expect, it } from 'vitest';

import type { ConstraintOutcome } from '../../../src/mechanics/toy-physics/toyPhysicsTypes';
import { constrainBody, integrateBody } from '../../../src/mechanics/toy-physics/ToyPhysicsSolver';

import { defaultBounds, makeBody } from './fixtures';

const OUTCOMES: ConstraintOutcome[] = ['none', 'settled', 'delivered'];

describe('toyPhysicsTypes runtime contracts', () => {
  it('ConstraintOutcome is only emitted through constrainBody branches', () => {
    const bounds = defaultBounds();
    const leftHit = makeBody({ id: 'a', x: bounds.leftEdge, vx: -10 });
    expect(OUTCOMES).toContain(constrainBody(leftHit, 'onField', bounds, 1 / 60));

    const fallingSettle = makeBody({ id: 'b', x: 200, height: bounds.radius - 1, vh: 0 });
    expect(constrainBody(fallingSettle, 'falling', bounds, 1 / 60)).toBe('settled');

    const chuteDeliver = makeBody({
      id: 'c',
      x: bounds.chuteEdge,
      height: -200,
      vh: -5,
    });
    expect(constrainBody(chuteDeliver, 'falling', bounds, 1 / 60)).toBe('delivered');
  });

  it('ToyBody and ToyMotion stay aligned after integrateBody', () => {
    const body = makeBody({ id: 'motion', vx: 40, vh: 0, angle: 0, restAngle: 0.1 });
    integrateBody(body, 0.05);
    expect(body.height).toBeLessThan(defaultBounds().radius);
    expect(body.x).toBeCloseTo(102, 5);
    expect(body.angle).toBeGreaterThan(0);
    expect(body.angle).toBeLessThan(body.restAngle + 0.25);
  });
});
