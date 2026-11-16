export type ToyKind = 'sphere' | 'cube' | 'star' | 'ghost';

export interface ToySpawnDefinition {
  readonly id: string;
  readonly kind: ToyKind;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly initialHeight?: number;
}

// Координаты указаны в логическом пространстве автомата.
// x — положение слева направо, y — глубина, angle — угол в радианах.
// initialHeight — высота над дном.
export const TOY_LAYOUT: readonly ToySpawnDefinition[] = [
  { id: 'toy-1-1', kind: 'sphere', x: 70, y: 270, angle: -1.15 },
  { id: 'toy-1-2', kind: 'cube', x: 132.5, y: 270, angle: 0 },
  { id: 'toy-1-3', kind: 'star', x: 195, y: 270, angle: 1.2 },
  { id: 'toy-1-4', kind: 'sphere', x: 257.5, y: 270, angle: -0.35 },
  { id: 'toy-1-5', kind: 'cube', x: 320, y: 270, angle: 0.8 },

  { id: 'toy-2-1', kind: 'cube', x: 85, y: 315, angle: -0.7 },
  { id: 'toy-2-2', kind: 'star', x: 141.25, y: 315, angle: 0.4 },
  { id: 'toy-2-3', kind: 'sphere', x: 197.5, y: 315, angle: -1.15 },
  { id: 'toy-2-4', kind: 'cube', x: 253.75, y: 315, angle: 0 },
  { id: 'toy-2-5', kind: 'star', x: 310, y: 315, angle: 1.2 },

  { id: 'toy-3-1', kind: 'star', x: 120, y: 360, angle: -0.35 },
  { id: 'toy-3-2', kind: 'sphere', x: 164, y: 360, angle: 0.8 },
  { id: 'toy-3-3', kind: 'cube', x: 208, y: 360, angle: -0.7 },
  { id: 'toy-3-4', kind: 'star', x: 252, y: 360, angle: 0.4 },
  { id: 'toy-3-5', kind: 'sphere', x: 296, y: 360, angle: -1.15 },

  { id: 'toy-upper-1', kind: 'star', x: 70, y: 270, angle: 0, initialHeight: 66 },
  { id: 'toy-upper-2', kind: 'sphere', x: 132.5, y: 270, angle: 1.2, initialHeight: 66 },
  { id: 'toy-upper-3', kind: 'cube', x: 195, y: 270, angle: -0.35, initialHeight: 66 },
  { id: 'toy-upper-4', kind: 'star', x: 257.5, y: 270, angle: 0.8, initialHeight: 66 },
  { id: 'toy-upper-5', kind: 'sphere', x: 320, y: 270, angle: -0.7, initialHeight: 66 },

  { id: 'toy-upper-6', kind: 'cube', x: 85, y: 315, angle: 0.4, initialHeight: 66 },
  { id: 'toy-upper-7', kind: 'star', x: 141.25, y: 315, angle: -1.15, initialHeight: 66 },
  { id: 'toy-upper-8', kind: 'sphere', x: 197.5, y: 315, angle: 0, initialHeight: 66 },
  { id: 'toy-upper-9', kind: 'cube', x: 253.75, y: 315, angle: 1.2, initialHeight: 66 },
  { id: 'toy-upper-10', kind: 'star', x: 310, y: 315, angle: -0.35, initialHeight: 66 },
];
