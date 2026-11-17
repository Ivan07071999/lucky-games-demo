import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../config';
import { ToyField, type ToyState } from './ToyField';

const GRAVITY = 900;
const BOUNCE = 0.18;
const ROLL_FRICTION = 0.96;
const CHUTE_ROLL_SPEED = 75;
const CHUTE_EXIT_HEIGHT = -105;

type ToyBody = {
  id: string;
  x: number;
  depth: number;
  height: number;
  vx: number;
  vh: number;
  angle: number;
  restAngle: number;
  canOverlapGlass: boolean;
};

export class ToyPhysicsWorld {
  private readonly field: ToyField;
  private readonly bodies = new Map<string, ToyBody>();
  private readonly radius: number;
  private readonly leftEdge: number;
  private readonly chuteEdge: number;
  private readonly glassClearance: number;
  private readonly rightEdge: number;

  constructor(field: ToyField, gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay) {
    this.field = field;
    this.radius = gameplay.toyFootprintRadius;
    this.leftEdge = gameplay.toyFloorLeftX;
    this.chuteEdge = gameplay.chute.x;
    this.glassClearance = gameplay.toyGlassClearance;
    this.rightEdge = gameplay.playArea.x + gameplay.playArea.width;

    const toys = field.listToys();
    const layout = new Map(gameplay.initialToys.map((toy) => [toy.id, toy]));
    toys.forEach((toy) => {
      const spawn = layout.get(toy.id);
      const restAngle = spawn?.angle ?? 0;
      this.bodies.set(toy.id, {
        id: toy.id,
        x: toy.x,
        depth: toy.y,
        height: spawn?.initialHeight ?? this.radius,
        vx: 0,
        vh: 0,
        angle: restAngle,
        restAngle,
        canOverlapGlass: spawn?.behindGlass ?? false,
      });
    });
  }

  getMotion(id: string): { height: number; rotation: number } | undefined {
    const body = this.bodies.get(id);
    return body ? { height: body.height, rotation: body.angle } : undefined;
  }

  isExposed(id: string): boolean {
    const body = this.bodies.get(id);
    if (!body) return false;

    return ![...this.bodies.values()].some((other) => {
      if (other.id === id || this.field.getToy(other.id)?.state !== 'onField') return false;
      return (
        other.height > body.height + this.radius &&
        Math.hypot(other.x - body.x, other.depth - body.depth) < this.radius * 2
      );
    });
  }

  release(id: string, x: number, depth: number, height: number): boolean {
    const body = this.bodies.get(id);
    if (!body || !this.field.beginFall(id)) return false;

    body.x = x;
    body.depth = depth;
    body.height = height;
    const releasedIntoChute = x > this.chuteEdge - this.radius;
    body.vx = releasedIntoChute ? 0 : CHUTE_ROLL_SPEED * 0.35;
    body.vh = 0;
    body.angle = 0;
    this.field.moveToy(id, x, depth);
    return true;
  }

  step(seconds: number): void {
    const moving = [...this.bodies.values()].filter((body) => {
      const state = this.field.getToy(body.id)?.state;
      return state === 'onField' || state === 'falling';
    });

    for (const body of moving) {
      body.vh -= GRAVITY * seconds;
      body.x += body.vx * seconds;
      body.height += body.vh * seconds;
      const movementTilt = Math.max(-0.25, Math.min(0.25, body.vx * 0.004));
      const targetAngle = body.restAngle + movementTilt;
      body.angle += (targetAngle - body.angle) * Math.min(1, seconds * 8);
      this.constrain(body, seconds);
    }

    const pile = moving.filter((body) => this.field.getToy(body.id)?.state === 'onField');
    for (let iteration = 0; iteration < 3; iteration++) {
      for (let i = 0; i < pile.length; i++) {
        for (let j = i + 1; j < pile.length; j++) {
          this.resolveCollision(pile[i], pile[j]);
        }
      }
      for (const body of pile) this.constrain(body, seconds);
    }

    for (const body of moving) {
      this.field.moveToy(body.id, body.x, body.depth);
    }
  }

  private constrain(body: ToyBody, seconds: number): void {
    const state = this.field.getToy(body.id)?.state;
    if (state === 'falling' && body.x > this.chuteEdge - this.radius) {
      body.vx = 0;
      if (body.height < CHUTE_EXIT_HEIGHT) this.field.deliver(body.id);
      return;
    }

    const left = this.leftEdge + this.radius;
    if (body.x < left) {
      body.x = left;
      body.vx = Math.abs(body.vx) * BOUNCE;
    }
    const rightBoundary = this.getRightBoundary(body, state);
    if (body.x > rightBoundary) {
      body.x = rightBoundary;
      body.vx = -Math.abs(body.vx) * BOUNCE;
    }
    if (body.height < this.radius) {
      body.height = this.radius;
      body.vh = Math.abs(body.vh) > 25 ? -body.vh * BOUNCE : 0;
      body.vx *= Math.pow(ROLL_FRICTION, seconds * 60);
      if (state === 'falling' && body.vh === 0) this.field.settle(body.id);
    }
  }

  private getRightBoundary(body: ToyBody, state: ToyState | undefined): number {
    const canOverlapGlass = state === 'onField' && body.canOverlapGlass;

    if (canOverlapGlass) {
      return this.rightEdge - this.radius;
    }

    return this.chuteEdge - this.glassClearance;
  }

  private resolveCollision(a: ToyBody, b: ToyBody): void {
    const diameter = this.radius * 2;
    const depthDistance = Math.abs(a.depth - b.depth);
    if (depthDistance >= this.radius) return;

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
}
