import { PRIZE_FLOOR_BOUNDS } from '../components/prize-hatch';

const MACHINE_ART_WIDTH = 670;
const MACHINE_ART_HEIGHT = 1357;
const MACHINE_VIEWPORT_MARGIN = -25;
const MACHINE_SCALE = 0.85;
const MACHINE_VERTICAL_OFFSET = 0.015;
const MACHINE_TOP_Y = -715;
const SCENE_TOP_MARGIN = 20;
const PRIZE_SCREEN_BOTTOM_MARGIN = 4;

export const MAIN_SCENE_POSITIONS = {
  connectorCeilingY: -420,
  joystick: { x: 180, y: 280 },
  dropButton: { x: 0, y: 280 },
  resetButton: { x: 180, y: -450 },
  prizeHatch: { x: 80, y: 485 },
  glassMonolith: { x: 175, y: 135 },
} as const;

export interface MainSceneLayout {
  readonly background: {
    readonly x: number;
    readonly y: number;
    readonly scale: number;
  };
  readonly cabinet: {
    readonly x: number;
    readonly y: number;
    readonly scale: number;
  };
}

export function calculateMainSceneLayout(
  width: number,
  height: number,
  backgroundWidth: number,
  backgroundHeight: number,
): MainSceneLayout {
  const backgroundScale = Math.max(width / backgroundWidth, height / backgroundHeight);
  const availableHeight = Math.max(1, height - SCENE_TOP_MARGIN - PRIZE_SCREEN_BOTTOM_MARGIN);
  const prizeBottomY = MAIN_SCENE_POSITIONS.prizeHatch.y + PRIZE_FLOOR_BOUNDS.bottom;
  const prizeRightX = MAIN_SCENE_POSITIONS.prizeHatch.x + PRIZE_FLOOR_BOUNDS.right;
  const cabinetScale = Math.min(
    Math.min(
      Math.max(1, width - MACHINE_VIEWPORT_MARGIN * 2) / MACHINE_ART_WIDTH,
      Math.max(1, height - MACHINE_VIEWPORT_MARGIN * 2) / MACHINE_ART_HEIGHT,
    ) * MACHINE_SCALE,
    availableHeight / (prizeBottomY - MACHINE_TOP_Y),
    Math.max(1, width / 2 - MACHINE_VIEWPORT_MARGIN) / prizeRightX,
  );

  const preferredY = height * (0.55 + MACHINE_VERTICAL_OFFSET);
  const highestY = SCENE_TOP_MARGIN - MACHINE_TOP_Y * cabinetScale;
  const lowestY = height - PRIZE_SCREEN_BOTTOM_MARGIN - prizeBottomY * cabinetScale;

  return {
    background: {
      x: width / 2,
      y: height / 2,
      scale: backgroundScale,
    },
    cabinet: {
      x: width / 2,
      y: Math.max(highestY, Math.min(preferredY, lowestY)),
      scale: cabinetScale,
    },
  };
}
