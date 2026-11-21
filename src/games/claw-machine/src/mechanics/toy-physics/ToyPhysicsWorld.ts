import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../../config';
import { ToyField } from '../ToyField';
import { ToyBodyStore } from './ToyBodyStore';
import { TOY_PHYSICS_CONFIG } from './toyPhysicsConfig';
import {
  constrainBody,
  integrateBody,
  isBodyExposed,
  resolvePileCollisions,
} from './ToyPhysicsSolver';
import type { ConstraintOutcome, ToyBody, ToyMotion, ToyPhysicsBounds } from './toyPhysicsTypes';

export class ToyPhysicsWorld {
  private readonly field: ToyField;
  private readonly bodies: ToyBodyStore;
  private readonly bounds: ToyPhysicsBounds;

  constructor(field: ToyField, gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay) {
    this.field = field;
    this.bodies = new ToyBodyStore(field, gameplay);
    this.bounds = {
      radius: gameplay.toyFootprintRadius,
      leftEdge: gameplay.toyFloorLeftX,
      chuteEdge: gameplay.chute.x,
      glassClearance: gameplay.toyGlassClearance,
      rightEdge: gameplay.playArea.x + gameplay.playArea.width,
    };
  }

  getMotion(id: string): ToyMotion | undefined {
    return this.bodies.getMotion(id);
  }

  isExposed(id: string): boolean {
    const body = this.bodies.get(id);
    if (!body) return false;

    const onFieldIds = new Set(this.field.toysAvailableForPickup().map((toy) => toy.id));
    return isBodyExposed(body, this.bodies.values(), onFieldIds, this.bounds.radius);
  }

  release(id: string, x: number, depth: number, height: number): boolean {
    const body = this.bodies.get(id);
    if (!body || !this.field.beginFall(id)) return false;

    body.x = x;
    body.depth = depth;
    body.height = height;
    const releasedIntoChute = x > this.bounds.chuteEdge - this.bounds.radius;
    body.vx = releasedIntoChute ? 0 : TOY_PHYSICS_CONFIG.chuteRollSpeed * 0.35;
    body.vh = 0;
    body.angle = 0;
    this.field.moveToy(id, x, depth);
    return true;
  }

  step(seconds: number): void {
    const moving = this.getMovingBodies();

    for (const body of moving) {
      integrateBody(body, seconds);
      this.applyConstraints(body, seconds);
    }

    this.resolvePile(moving, seconds);
    this.syncFieldPositions(moving);
  }

  private getMovingBodies(): ToyBody[] {
    return this.bodies.values().filter((body) => {
      const state = this.field.getToy(body.id)?.state;
      return state === 'onField' || state === 'falling';
    });
  }

  private resolvePile(moving: readonly ToyBody[], seconds: number): void {
    const pile = moving.filter((body) => this.field.getToy(body.id)?.state === 'onField');
    resolvePileCollisions(
      pile,
      this.bounds.radius,
      TOY_PHYSICS_CONFIG.collisionIterations,
      (body) => this.applyConstraints(body, seconds),
    );
  }

  private applyConstraints(body: ToyBody, seconds: number): void {
    const state = this.field.getToy(body.id)?.state;
    this.applyOutcome(body.id, constrainBody(body, state, this.bounds, seconds));
  }

  private applyOutcome(id: string, outcome: ConstraintOutcome): void {
    if (outcome === 'settled') this.field.settle(id);
    if (outcome === 'delivered') this.field.deliver(id);
  }

  private syncFieldPositions(moving: readonly ToyBody[]): void {
    for (const body of moving) {
      this.field.moveToy(body.id, body.x, body.depth);
    }
  }
}
