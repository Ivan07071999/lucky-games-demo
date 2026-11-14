import { Point } from 'pixi.js';
import { CLAW_Z_GRAB, CLAW_Z_HOME } from './clawSceneGeometry';
import type { ClawViewState, ToyViewState } from './clawSceneTypes';
import type { ClawSceneLayout } from './gameLayout';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function playAreaHomeY(layout: ClawSceneLayout, logicalY: number): number {
  const play = layout.playAreaBounds;
  const padding = 8 * layout.geometry.objectScale;
  const depth = clamp(logicalY / layout.geometry.logicDomain.height, 0, 1);

  return play.y + padding + (play.height - padding * 2) * depth ** 6;
}

/** Смещение «головки» клешни относительно точки игрушки в захвате (экранный Y). */
export const CLAW_HEAD_GRAB_OFFSET_Y = 0;

/** Горизонтальная позиция и «пол» по логическому полю domain (x,y), без учёта Z. */
export function mapLogicFloorToDesign(
  layout: ClawSceneLayout,
  logicalX: number,
  logicalY: number,
): Point {
  const { logicDomain } = layout.geometry;
  const play = layout.playAreaBounds;

  const nx = clamp(logicalX, 0, logicDomain.width) / logicDomain.width;
  const ny = clamp(logicalY, 0, logicDomain.height) / logicDomain.height;

  return new Point(play.x + nx * play.width, play.y + ny * play.height);
}

/**
 * Z: 220 = поднята (home, выше на экране), 0 = глубина захвата (ниже на экране).
 */
export function mapLogicZToDesignY(layout: ClawSceneLayout, logicalY: number, z: number): number {
  const grabAnchorY = mapLogicFloorToDesign(layout, 0, logicalY).y + CLAW_HEAD_GRAB_OFFSET_Y;
  const homeY = playAreaHomeY(layout, logicalY);

  const maxZ = layout.geometry.clawMaxZ;
  const t = clamp(z, CLAW_Z_GRAB, maxZ) / maxZ;

  return grabAnchorY - t * (grabAnchorY - homeY);
}

export function mapClawToDesign(layout: ClawSceneLayout, state: ClawViewState): Point {
  const floor = mapLogicFloorToDesign(layout, state.x, state.y);
  const headY = mapLogicZToDesignY(layout, state.y, state.z);
  return new Point(floor.x, headY);
}

export function mapToyToDesign(layout: ClawSceneLayout, toy: ToyViewState): Point {
  const floor = mapLogicFloorToDesign(layout, toy.x, toy.y);
  if (toy.z <= 0) return floor;
  const headY = mapLogicZToDesignY(layout, toy.y, toy.z);
  return new Point(floor.x, headY);
}

export const LOGIC_DOMAIN_EXAMPLES = {
  cornerMin: { x: 0, y: 0, z: CLAW_Z_GRAB },
  cornerMax: { x: 480, y: 360, z: CLAW_Z_GRAB },
  home: { x: 240, y: 180, z: CLAW_Z_HOME },
  grabCenter: { x: 240, y: 180, z: CLAW_Z_GRAB },
} as const;
