import {
  circlesOverlap,
  distanceSquared,
  type Circle,
  type ClawMachineGameplayConfig,
  type Vec2,
} from '../config';
import type { ClawRig } from './ClawRig';
import type { Toy } from './ToyField';

export interface PickupAttemptResult {
  readonly toyId: string | null;
  readonly candidates: readonly string[];
}

function clawGrabCircle(clawCenter: Vec2, gameplay: ClawMachineGameplayConfig): Circle {
  return {
    center: clawCenter,
    radius: gameplay.clawFootprint.radius,
  };
}

function toyCircle(toy: Toy, gameplay: ClawMachineGameplayConfig): Circle {
  return {
    center: { x: toy.x, y: toy.y },
    radius: gameplay.toyFootprintRadius,
  };
}

function compareCandidates(a: Toy, b: Toy, clawCenter: Vec2): number {
  const distA = distanceSquared(clawCenter, { x: a.x, y: a.y });
  const distB = distanceSquared(clawCenter, { x: b.x, y: b.y });
  if (distA !== distB) {
    return distA - distB;
  }
  return a.id.localeCompare(b.id);
}

/**
 * Детерминированный выбор игрушки по пересечению области захвата.
 * Клешня должна быть на глубине захвата; иначе приз не выбирается.
 */
export function resolvePickupTarget(
  claw: ClawRig,
  availableToys: readonly Toy[],
  gameplay: ClawMachineGameplayConfig,
  grabDepthZ: number = gameplay.grabDepthZ,
): PickupAttemptResult {
  if (!claw.isAtGrabDepth(grabDepthZ)) {
    return { toyId: null, candidates: [] };
  }

  return previewPickupTarget(claw.footprintCenter, availableToys, gameplay);
}

export function previewPickupTarget(
  center: Vec2,
  availableToys: readonly Toy[],
  gameplay: ClawMachineGameplayConfig,
): PickupAttemptResult {
  const grab = clawGrabCircle(center, gameplay);
  const overlapping = availableToys.filter((toy) => circlesOverlap(grab, toyCircle(toy, gameplay)));

  if (overlapping.length === 0) {
    return { toyId: null, candidates: [] };
  }

  const sorted = [...overlapping].sort((a, b) => compareCandidates(a, b, center));
  const candidates = sorted.map((t) => t.id);
  return { toyId: sorted[0]?.id ?? null, candidates };
}

export function overlapsAnyToy(
  clawCenter: Vec2,
  toys: readonly Toy[],
  gameplay: ClawMachineGameplayConfig,
): boolean {
  const grab = clawGrabCircle(clawCenter, gameplay);
  return toys.some((toy) => circlesOverlap(grab, toyCircle(toy, gameplay)));
}
