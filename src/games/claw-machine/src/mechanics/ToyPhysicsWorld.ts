import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../config';
import { ToyField } from './ToyField';

const GRAVITY = 900;
const BOUNCE = 0.18;
const ROLL_FRICTION = 0.96;
const CHUTE_ROLL_SPEED = -75;
const REST_ANGLES = [-1.15, -0.7, -0.35, 0, 0.4, 0.8, 1.2];
// Совпадает с экранной позицией игрушки под поднятой клешнёй.
const RELEASE_HEIGHT = 494;

type ToyBody = {
  id: string;
  x: number;
  depth: number;
  height: number;
  vx: number;
  vh: number;
  angle: number;
  restAngle: number;
};

export class ToyPhysicsWorld {
  private readonly field: ToyField;
  private readonly bodies = new Map<string, ToyBody>();
  private readonly radius: number;
  private readonly chuteEdge: number;
  private readonly rightEdge: number;

  constructor(field: ToyField, gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay) {
    this.field = field;
    this.radius = gameplay.toyFootprintRadius;
    this.chuteEdge = gameplay.chute.x + gameplay.chute.width;
    this.rightEdge = gameplay.playArea.x + gameplay.playArea.width;

    const toys = field.listToys();
    const depthRows = [...new Set(toys.map((toy) => toy.y))].sort((a, b) => a - b);
    toys.forEach((toy, index) => {
      const layer = depthRows.indexOf(toy.y);
      const restAngle = REST_ANGLES[(index * 3) % REST_ANGLES.length];
      this.bodies.set(toy.id, {
        id: toy.id,
        x: toy.x,
        depth: toy.y,
        height: this.radius * (1 + layer * 2),
        vx: 0,
        vh: 0,
        angle: restAngle,
        restAngle,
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
        Math.abs(other.depth - body.depth) < this.radius &&
        Math.abs(other.x - body.x) < this.radius * 1.5
      );
    });
  }

  release(id: string, x: number, depth: number): boolean {
    const body = this.bodies.get(id);
    if (!body || !this.field.beginFall(id)) return false;

    body.x = x;
    body.depth = depth;
    body.height = RELEASE_HEIGHT;
    body.vx = CHUTE_ROLL_SPEED * 0.35;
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
    if (state === 'falling' && body.x < this.chuteEdge + this.radius) {
      const chuteFloor = -45;
      if (body.height < chuteFloor) {
        body.height = chuteFloor;
        body.vh = Math.abs(body.vh) > 25 ? -body.vh * BOUNCE : 0;
        body.vx = Math.min(body.vx, CHUTE_ROLL_SPEED);
      }
      if (body.x < -this.radius) this.field.deliver(body.id);
      return;
    }

    const left = this.chuteEdge + this.radius;
    if (body.x < left) {
      body.x = left;
      body.vx = Math.abs(body.vx) * BOUNCE;
    }
    if (body.x > this.rightEdge - this.radius) {
      body.x = this.rightEdge - this.radius;
      body.vx = -Math.abs(body.vx) * BOUNCE;
    }
    if (body.height < this.radius) {
      body.height = this.radius;
      body.vh = Math.abs(body.vh) > 25 ? -body.vh * BOUNCE : 0;
      body.vx *= Math.pow(ROLL_FRICTION, seconds * 60);
      if (state === 'falling' && body.vh === 0) this.field.settle(body.id);
    }
  }

  private resolveCollision(a: ToyBody, b: ToyBody): void {
    const dx = b.x - a.x;
    const dh = b.height - a.height;
    const distance = Math.hypot(dx, dh);
    const diameter = this.radius * 2;
    if (distance >= diameter) return;

    const nx = distance > 0 ? dx / distance : 1;
    const nh = distance > 0 ? dh / distance : 0;
    const correction = (diameter - distance) / 2;
    a.x -= nx * correction;
    a.height -= nh * correction;
    b.x += nx * correction;
    b.height += nh * correction;

    const relativeSpeed = (b.vx - a.vx) * nx + (b.vh - a.vh) * nh;
    if (relativeSpeed >= 0) return;
    const impulse = (-(1 + BOUNCE) * relativeSpeed) / 2;
    a.vx -= impulse * nx;
    a.vh -= impulse * nh;
    b.vx += impulse * nx;
    b.vh += impulse * nh;
  }
}
