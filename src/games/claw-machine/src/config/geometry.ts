/** Логическая 2D-точка внутри игрового поля (X/Y). */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** Ось-выровненный прямоугольник в логических координатах. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Круг в плоскости X/Y (используется для области захвата и игрушек). */
export interface Circle {
  readonly center: Vec2;
  readonly radius: number;
}

export function distanceSquared(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function circlesOverlap(a: Circle, b: Circle): boolean {
  const reach = a.radius + b.radius;
  return distanceSquared(a.center, b.center) <= reach * reach;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function rectCenter(rect: Rect): Vec2 {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}
