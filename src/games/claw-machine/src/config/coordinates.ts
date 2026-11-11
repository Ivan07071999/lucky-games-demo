import type { Vec2 } from './geometry';
import { clamp } from './geometry';

/**
 * Связь логических координат поля и координат сцены Pixi (без импорта Pixi).
 * Логическое поле: начало в левом верхнем углу play area, Y вниз, Z — высота клешни.
 */
export interface LogicalToSceneMapping {
  /** Масштаб: логические единицы → пиксели сцены. */
  readonly scale: number;
  /** Смещение левого верхнего угла play area на сцене. */
  readonly origin: Vec2;
}

/** Преобразует точку поля (X/Y) в координаты сцены. */
export function logicalPointToScene(point: Vec2, mapping: LogicalToSceneMapping): Vec2 {
  return {
    x: mapping.origin.x + point.x * mapping.scale,
    y: mapping.origin.y + point.y * mapping.scale,
  };
}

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
