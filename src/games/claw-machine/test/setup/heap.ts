import { expect } from 'vitest';

import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../../src/config';
import { ToyField, type Toy, type ToyState } from '../../src/mechanics/ToyField';
import { ToyBodyStore } from '../../src/mechanics/toy-physics/ToyBodyStore';
import { ToyPhysicsWorld } from '../../src/mechanics/toy-physics/ToyPhysicsWorld';
import type { ToyBody, ToyPhysicsBounds } from '../../src/mechanics/toy-physics/toyPhysicsTypes';

export const HEAP_FRAME_SECONDS = 1 / 60;
export const MAX_SETTLE_FRAMES = 360;

export const defaultGameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay;

export function seedToy(
  id: string,
  x = 100,
  y = 100,
  state: ToyState = 'onField',
  kind: Toy['kind'] = 'ghost',
): Toy {
  return { id, kind, x, y, state };
}

export function makeBody(overrides: Partial<ToyBody> & Pick<ToyBody, 'id'>): ToyBody {
  return {
    x: 100,
    depth: 100,
    height: defaultGameplay.toyFootprintRadius,
    vx: 0,
    vh: 0,
    angle: 0,
    restAngle: 0,
    canOverlapGlass: false,
    ...overrides,
  };
}

export function physicsBounds(
  gameplay: ClawMachineGameplayConfig = defaultGameplay,
): ToyPhysicsBounds {
  return {
    radius: gameplay.toyFootprintRadius,
    leftEdge: gameplay.toyFloorLeftX,
    chuteEdge: gameplay.chute.x,
    glassClearance: gameplay.toyGlassClearance,
    rightEdge: gameplay.playArea.x + gameplay.playArea.width,
  };
}

export function gameplayWithSpawns(
  initialToys: ClawMachineGameplayConfig['initialToys'],
): ClawMachineGameplayConfig {
  return { ...defaultGameplay, initialToys };
}

export function gameplayWithFootprintRadius(
  toyFootprintRadius: number,
  clawFootprintRadius = defaultGameplay.clawFootprint.radius,
): ClawMachineGameplayConfig {
  return {
    ...defaultGameplay,
    toyFootprintRadius,
    clawFootprint: { ...defaultGameplay.clawFootprint, radius: clawFootprintRadius },
  };
}

export type HeapContext = {
  field: ToyField;
  world: ToyPhysicsWorld;
  bodies: ToyBodyStore;
  gameplay: ClawMachineGameplayConfig;
  bounds: ToyPhysicsBounds;
};

export function createHeap(
  toys?: Iterable<Toy>,
  gameplay: ClawMachineGameplayConfig = defaultGameplay,
): HeapContext {
  const field = new ToyField(gameplay, toys);
  const world = new ToyPhysicsWorld(field, gameplay);
  const bodies = new ToyBodyStore(field, gameplay);
  return { field, world, bodies, gameplay, bounds: physicsBounds(gameplay) };
}

export function findBody(ctx: HeapContext, id: string): ToyBody | undefined {
  return ctx.bodies.get(id);
}

export function emptyField(): HeapContext {
  return createHeap([]);
}

export function singleToyField(x = 120, y = 260): HeapContext {
  return createHeap([seedToy('solo', x, y)]);
}

export function overlapCandidatesField(centerX = 200, centerY = 200): HeapContext {
  return createHeap([
    seedToy('near-a', centerX + 1, centerY),
    seedToy('near-b', centerX + 3, centerY + 1),
    seedToy('far', centerX + 80, centerY),
  ]);
}

export function settledPileField(): HeapContext {
  const gameplay = gameplayWithSpawns([
    { id: 'base', kind: 'ghost', x: 160, y: 220, angle: 0 },
    { id: 'mid', kind: 'ghost', x: 162, y: 221, angle: 0, initialHeight: 48 },
    { id: 'top', kind: 'ghost', x: 161, y: 219, angle: 0, initialHeight: 58 },
  ]);
  const toys = [seedToy('base', 160, 220), seedToy('mid', 162, 221), seedToy('top', 161, 219)];
  return createHeap(toys, gameplay);
}

export function advanceFrames(ctx: HeapContext, frames: number, dt = HEAP_FRAME_SECONDS): void {
  for (let i = 0; i < frames; i++) {
    ctx.world.step(dt);
  }
}

export function advanceUntilSettled(
  ctx: HeapContext,
  toyId: string,
  maxFrames = MAX_SETTLE_FRAMES,
  dt = HEAP_FRAME_SECONDS,
): number {
  for (let frame = 0; frame < maxFrames; frame++) {
    const state = ctx.field.getToy(toyId)?.state;
    if (state === 'delivered') return frame;
    if (state === 'onField') {
      const motion = ctx.world.getMotion(toyId);
      const floor = ctx.bounds.radius;
      if (motion && Math.abs(motion.height - floor) < 0.25) return frame;
    }
    ctx.world.step(dt);
  }
  return maxFrames;
}

export function cloneStepSequence(
  build: () => HeapContext,
  frames: number,
  dt = HEAP_FRAME_SECONDS,
): [HeapContext, HeapContext] {
  const a = build();
  const b = build();
  advanceFrames(a, frames, dt);
  advanceFrames(b, frames, dt);
  return [a, b];
}

export type PileInvariantOptions = {
  checkPlanOverlap?: boolean;
};

export function assertPileInvariants(
  ctx: HeapContext,
  options: PileInvariantOptions = { checkPlanOverlap: true },
): void {
  const { field, bodies, bounds } = ctx;
  const onField = field.toysAvailableForPickup();

  for (const toy of field.listToys()) {
    expect(Number.isFinite(toy.x)).toBe(true);
    expect(Number.isFinite(toy.y)).toBe(true);
    expect(['onField', 'grabbed', 'falling', 'delivered']).toContain(toy.state);
  }

  for (const body of bodies.values()) {
    expect(Number.isFinite(body.x)).toBe(true);
    expect(Number.isFinite(body.depth)).toBe(true);
    expect(Number.isFinite(body.height)).toBe(true);
    const minX = bounds.leftEdge + bounds.radius;
    const maxX =
      (body.canOverlapGlass ? bounds.rightEdge : bounds.chuteEdge - bounds.glassClearance) -
      bounds.radius;
    if (field.getToy(body.id)?.state === 'onField' || field.getToy(body.id)?.state === 'falling') {
      expect(body.x).toBeGreaterThanOrEqual(minX - 0.01);
      expect(body.x).toBeLessThanOrEqual(maxX + 0.01);
    }
  }

  if (!options.checkPlanOverlap) {
    expect(onField.every((t) => t.state === 'onField')).toBe(true);
    return;
  }

  const bodiesOnField = bodies.values().filter((b) => {
    const state = field.getToy(b.id)?.state;
    return state === 'onField';
  });
  for (let i = 0; i < bodiesOnField.length; i++) {
    for (let j = i + 1; j < bodiesOnField.length; j++) {
      const a = bodiesOnField[i];
      const b = bodiesOnField[j];
      if (Math.abs(a.depth - b.depth) > bounds.radius * 2) continue;
      const dx = Math.abs(a.x - b.x);
      const sameLayer = Math.abs(a.height - b.height) < bounds.radius * 0.15;
      const minSep = bounds.radius * 0.9;
      if (sameLayer) {
        expect(dx).toBeGreaterThanOrEqual(minSep);
      }
    }
  }

  expect(onField.every((t) => t.state === 'onField')).toBe(true);
}

export function beginFall(
  ctx: HeapContext,
  id: string,
  x: number,
  depth: number,
  height: number,
): boolean {
  ctx.field.markGrabbed(id);
  return ctx.world.release(id, x, depth, height);
}
