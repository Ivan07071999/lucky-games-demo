import { CLAW_MACHINE_CONFIG } from '../config';
import { TOY_SIZE } from '../components/toy';
import type { ClawViewState, ToyViewState } from './clawSceneTypes';

const CLAW_HOME_Y = -320;
const TOY_FLOOR_BACK_Y = 155;
const TOY_FLOOR_FRONT_Y = 230;
const HORIZONTAL_SCALE = 0.85;
const TOY_HEIGHT_SCALE = 1.15;
const DEPTH_SCALE = 0.35;
const DESCENT_DISTANCE = 420;
const CARRIED_TOY_OFFSET = 50;

const { clawHome, playArea, toyFootprintRadius, zRange } = CLAW_MACHINE_CONFIG.gameplay;

function projectX(x: number): number {
  return (x - clawHome.x) * HORIZONTAL_SCALE;
}

export function projectSwayX(offset: number): number {
  return offset * HORIZONTAL_SCALE;
}

function projectDepth(y: number): number {
  return (y - clawHome.y) * DEPTH_SCALE;
}

export function projectFloorPoint(x: number, y: number): { x: number; y: number } {
  const depth = Math.max(0, Math.min(1, y / playArea.height));
  const floorY = TOY_FLOOR_BACK_Y + (TOY_FLOOR_FRONT_Y - TOY_FLOOR_BACK_Y) * depth;

  return { x: projectX(x), y: floorY };
}

export function projectClaw(state: Pick<ClawViewState, 'x' | 'y' | 'z'>): {
  x: number;
  y: number;
} {
  const descent = (zRange.max - state.z) / (zRange.max - zRange.min);
  return {
    x: projectX(state.x),
    y: CLAW_HOME_Y + projectDepth(state.y) + descent * DESCENT_DISTANCE,
  };
}

export function projectToy(state: ToyViewState): { x: number; y: number } {
  if (state.carried) {
    const claw = projectClaw(state);
    return { x: claw.x, y: claw.y + CARRIED_TOY_OFFSET };
  }

  const floor = projectFloorPoint(state.x, state.y);
  const heightAboveFloor = Math.max(0, state.height - toyFootprintRadius);
  return { x: floor.x, y: floor.y - heightAboveFloor * TOY_HEIGHT_SCALE };
}

export function calculateToyReleaseHeight(state: Pick<ClawViewState, 'x' | 'y' | 'z'>): number {
  const claw = projectClaw(state);
  const floor = projectFloorPoint(state.x, state.y);
  const carriedToyBottom = claw.y + CARRIED_TOY_OFFSET + TOY_SIZE / 2;
  const height = toyFootprintRadius + (floor.y - carriedToyBottom) / TOY_HEIGHT_SCALE;

  return Math.max(toyFootprintRadius, height);
}
