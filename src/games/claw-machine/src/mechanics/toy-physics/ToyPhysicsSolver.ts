import type { ToyState } from '../ToyField';
import { TOY_PHYSICS_CONFIG } from './toyPhysicsConfig';
import type { ConstraintOutcome, ToyBody, ToyPhysicsBounds } from './toyPhysicsTypes';

export function integrateBody(body: ToyBody, seconds: number): void {
  body.vh -= TOY_PHYSICS_CONFIG.gravity * seconds;
  body.x += body.vx * seconds;
  body.height += body.vh * seconds;

  const { maxMovementTilt, movementTiltFactor, rotationFollowSpeed } = TOY_PHYSICS_CONFIG;
  const movementTilt = Math.max(
    -maxMovementTilt,
    Math.min(maxMovementTilt, body.vx * movementTiltFactor),
  );
  const targetAngle = body.restAngle + movementTilt;
  body.angle += (targetAngle - body.angle) * Math.min(1, seconds * rotationFollowSpeed);
}

export function constrainBody(
  body: ToyBody,
  state: ToyState | undefined,
  bounds: ToyPhysicsBounds,
  seconds: number,
): ConstraintOutcome {
  if (state === 'falling' && body.x > bounds.chuteEdge - bounds.radius) {
    body.vx = 0;
    return body.height < TOY_PHYSICS_CONFIG.chuteExitHeight ? 'delivered' : 'none';
  }

  const left = bounds.leftEdge + bounds.radius;
  if (body.x < left) {
    body.x = left;
    body.vx = Math.abs(body.vx) * TOY_PHYSICS_CONFIG.bounce;
  }

  const right = getRightBoundary(body, state, bounds);
  if (body.x > right) {
    body.x = right;
    body.vx = -Math.abs(body.vx) * TOY_PHYSICS_CONFIG.bounce;
  }

  if (body.height >= bounds.radius) return 'none';

  body.height = bounds.radius;
  body.vh = Math.abs(body.vh) > 25 ? -body.vh * TOY_PHYSICS_CONFIG.bounce : 0;
  body.vx *= Math.pow(TOY_PHYSICS_CONFIG.rollFriction, seconds * 60);
  return state === 'falling' && body.vh === 0 ? 'settled' : 'none';
}

export function resolvePileCollisions(
  bodies: readonly ToyBody[],
  radius: number,
  iterations: number,
  constrain: (body: ToyBody) => void,
): void {
  for (let iteration = 0; iteration < iterations; iteration++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        resolveCollision(bodies[i], bodies[j], radius);
      }
    }

    for (const body of bodies) constrain(body);
  }
}

export function isBodyExposed(
  body: ToyBody,
  bodies: readonly ToyBody[],
  onFieldIds: ReadonlySet<string>,
  radius: number,
): boolean {
  return !bodies.some((other) => {
    if (other.id === body.id || !onFieldIds.has(other.id)) return false;
    return (
      other.height > body.height + radius &&
      Math.hypot(other.x - body.x, other.depth - body.depth) < radius * 2
    );
  });
}

function getRightBoundary(
  body: ToyBody,
  state: ToyState | undefined,
  bounds: ToyPhysicsBounds,
): number {
  if (state === 'onField' && body.canOverlapGlass) {
    return bounds.rightEdge - bounds.radius;
  }

  return bounds.chuteEdge - bounds.glassClearance;
}

function resolveCollision(a: ToyBody, b: ToyBody, radius: number): void {
  const diameter = radius * 2;
  const depthDistance = Math.abs(a.depth - b.depth);
  if (depthDistance >= radius) return;

  const collisionDiameter = Math.sqrt(diameter * diameter - depthDistance * depthDistance);
  const dx = b.x - a.x;
  if (Math.abs(dx) >= collisionDiameter) return;

  const requiredHeightGap = Math.sqrt(collisionDiameter * collisionDiameter - dx * dx);
  const heightGap = Math.abs(b.height - a.height);
  if (heightGap >= requiredHeightGap || heightGap < Number.EPSILON) return;

  const lower = a.height < b.height ? a : b;
  const upper = lower === a ? b : a;
  upper.height = lower.height + requiredHeightGap;
  if (upper.vh < 0) upper.vh = 0;
}
