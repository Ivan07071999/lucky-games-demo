import { type ClawMachineGameplayConfig, type Vec2 } from '../config';
import type { ClawRig } from './ClawRig';
import type { Toy } from './ToyField';

export interface PickupAttemptResult {
  readonly toyId: string | null;
  readonly candidates: readonly string[];
}

const DEPTH_REACH_MULTIPLIER = 2.5;

function pickupDistanceSquared(center: Vec2, toy: Toy): number {
  const dx = center.x - toy.x;
  const dy = (center.y - toy.y) / DEPTH_REACH_MULTIPLIER;
  return dx * dx + dy * dy;
}

function compareCandidates(a: Toy, b: Toy, clawCenter: Vec2): number {
  const distA = pickupDistanceSquared(clawCenter, a);
  const distB = pickupDistanceSquared(clawCenter, b);
  if (distA !== distB) {
    return distA - distB;
  }
  return a.id.localeCompare(b.id);
}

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
  const reach = gameplay.clawFootprint.radius + gameplay.toyFootprintRadius;
  const overlapping = availableToys.filter(
    (toy) => pickupDistanceSquared(center, toy) <= reach * reach,
  );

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
  const reach = gameplay.clawFootprint.radius + gameplay.toyFootprintRadius;
  return toys.some((toy) => pickupDistanceSquared(clawCenter, toy) <= reach * reach);
}
