export type ToyKind = 'frankenstein' | 'ghost' | 'skeleton' | 'vampire' | 'zombie';

export interface ToySpawnDefinition {
  readonly id: string;
  readonly kind: ToyKind;
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  readonly initialHeight?: number;
  readonly behindGlass?: boolean;
}

// Координаты указаны в логическом пространстве автомата.
// x — положение слева направо, y — глубина, angle — угол в радианах.
// initialHeight — высота над дном.
// behindGlass разрешает игрушке находиться справа за стеклянной панелью.
export const TOY_LAYOUT: readonly ToySpawnDefinition[] = [
  { id: 'toy-bottom-1', kind: 'frankenstein', x: 0, y: 180, angle: -0.2 },
  { id: 'toy-bottom-2', kind: 'ghost', x: 80, y: 280, angle: 0 },
  { id: 'toy-bottom-3', kind: 'skeleton', x: 150, y: 350, angle: -0.15 },
  { id: 'toy-bottom-4', kind: 'vampire', x: 200, y: 170, angle: -0.1 },
  { id: 'toy-bottom-5', kind: 'zombie', x: 300, y: 200, angle: -0.15 },
  {
    id: 'toy-bottom-6',
    kind: 'frankenstein',
    x: 415,
    y: 80,
    angle: 0.25,
    behindGlass: true,
  },
  { id: 'toy-bottom-7', kind: 'ghost', x: 365, y: 50, angle: 0.1, behindGlass: true },
  { id: 'toy-bottom-8', kind: 'skeleton', x: 310, y: 260, angle: -0.9 },

  { id: 'toy-middle-1', kind: 'vampire', x: 6, y: 184, angle: 0.18, initialHeight: 66 },
  { id: 'toy-middle-2', kind: 'zombie', x: 86, y: 276, angle: -0.15, initialHeight: 66 },
  { id: 'toy-middle-3', kind: 'frankenstein', x: 154, y: 346, angle: -0.12, initialHeight: 66 },
  { id: 'toy-middle-4', kind: 'ghost', x: 194, y: 174, angle: 0.16, initialHeight: 66 },
  { id: 'toy-middle-5', kind: 'skeleton', x: 294, y: 204, angle: -0.18, initialHeight: 66 },
  {
    id: 'toy-middle-6',
    kind: 'vampire',
    x: 409,
    y: 84,
    angle: -0.14,
    initialHeight: 66,
    behindGlass: true,
  },
  {
    id: 'toy-middle-7',
    kind: 'zombie',
    x: 370,
    y: 54,
    angle: 0.16,
    initialHeight: 66,
    behindGlass: true,
  },
  { id: 'toy-middle-8', kind: 'frankenstein', x: 304, y: 256, angle: -0.12, initialHeight: 66 },

  { id: 'toy-top-1', kind: 'ghost', x: 10, y: 180, angle: 0.12, initialHeight: 110 },
  { id: 'toy-top-2', kind: 'skeleton', x: 92, y: 280, angle: -0.14, initialHeight: 110 },
];
