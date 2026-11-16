import { CLAW_MACHINE_CONFIG } from '../config';
import type { ClawViewState, ToyViewState } from './clawSceneTypes';

const CLAW_HOME_Y = -320;
const TOY_FLOOR_Y = 150;
const HORIZONTAL_SCALE = 0.85;
const DEPTH_SCALE = 0.35;
const DESCENT_DISTANCE = 420;
const CARRIED_TOY_OFFSET = 50;

const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;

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
  return { x: projectX(x), y: TOY_FLOOR_Y + projectDepth(y) };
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
  return { x: floor.x, y: floor.y - state.height * HORIZONTAL_SCALE };
}
