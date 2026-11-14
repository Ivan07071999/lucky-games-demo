import type { Vec2 } from './geometry';
import { clamp } from './geometry';

/** Ограничивает логическую точку прямоугольником play area. */
export function clampToPlayArea(
  point: Vec2,
  playArea: { readonly width: number; readonly height: number },
): Vec2 {
  return {
    x: clamp(point.x, 0, playArea.width),
    y: clamp(point.y, 0, playArea.height),
  };
}
