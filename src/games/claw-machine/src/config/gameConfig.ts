import type { Circle, Rect, Vec2 } from './geometry';

export type ToyKind = 'sphere' | 'cube' | 'star';

export interface ToySpawnDefinition {
  readonly id: string;
  readonly kind: ToyKind;
  readonly x: number;
  readonly y: number;
}

/** Границы и геометрия, влияющие на правила захвата (не зависят от FPS и анимации). */
export interface ClawMachineGameplayConfig {
  readonly playArea: Rect;
  /** Безопасный отступ от краёв для центра клешни. */
  readonly clawTravelBounds: Rect;
  readonly clawHome: Vec2;
  readonly chute: Rect;
  readonly grabDepthZ: number;
  readonly zRange: { readonly min: number; readonly max: number };
  readonly clawFootprint: Circle;
  readonly toyFootprintRadius: number;
  readonly initialToys: readonly ToySpawnDefinition[];
}

/** Длительности фаз и скорость — только для показа; не меняют исход захвата. */
export interface ClawMachinePresentationConfig {
  readonly clawMoveSpeedUnitsPerSecond: number;
  readonly clawDescendSpeedUnitsPerSecond: number;
  readonly phaseDurationsMs: {
    readonly descending: number;
    readonly grabbing: number;
    readonly ascending: number;
    readonly delivering: number;
    readonly releasing: number;
    readonly presenting: number;
    readonly returning: number;
  };
  readonly shortenedAnimationFactor: number;
}

/** Палитра и параметры линий для Graphics-компонентов (без ассетов). */
export interface ClawGraphicsPalette {
  readonly roomBackground: number;
  readonly machineBody: number;
  readonly machineGlass: number;
  readonly clawMetal: number;
  readonly rope: number;
  readonly toyColors: Record<ToyKind, number>;
  readonly hudPrimary: number;
  readonly hudText: number;
  readonly lineWidth: number;
}

export interface ClawMachineConfig {
  readonly gameplay: ClawMachineGameplayConfig;
  readonly presentation: ClawMachinePresentationConfig;
  readonly graphics: ClawGraphicsPalette;
}

const PLAY_WIDTH = 480;
const PLAY_HEIGHT = 360;
const MARGIN = 24;

export const CLAW_MACHINE_CONFIG: ClawMachineConfig = {
  gameplay: {
    playArea: { x: 0, y: 0, width: PLAY_WIDTH, height: PLAY_HEIGHT },
    clawTravelBounds: {
      x: MARGIN,
      y: MARGIN,
      width: PLAY_WIDTH - MARGIN * 2,
      height: PLAY_HEIGHT - MARGIN * 2,
    },
    clawHome: { x: PLAY_WIDTH / 2, y: MARGIN + 8 },
    chute: {
      x: PLAY_WIDTH / 2 - 40,
      y: PLAY_HEIGHT - 56,
      width: 80,
      height: 48,
    },
    grabDepthZ: 0,
    zRange: { min: 0, max: 220 },
    clawFootprint: {
      center: { x: 0, y: 0 },
      radius: 28,
    },
    toyFootprintRadius: 22,
    initialToys: [
      { id: 'toy-a', kind: 'sphere', x: 120, y: 260 },
      { id: 'toy-b', kind: 'cube', x: 240, y: 280 },
      { id: 'toy-c', kind: 'star', x: 360, y: 250 },
      { id: 'toy-d', kind: 'sphere', x: 180, y: 220 },
      { id: 'toy-e', kind: 'cube', x: 300, y: 230 },
    ],
  },
  presentation: {
    clawMoveSpeedUnitsPerSecond: 180,
    clawDescendSpeedUnitsPerSecond: 140,
    phaseDurationsMs: {
      descending: 900,
      grabbing: 350,
      ascending: 800,
      delivering: 700,
      releasing: 400,
      presenting: 1200,
      returning: 600,
    },
    shortenedAnimationFactor: 0.55,
  },
  graphics: {
    roomBackground: 0x1b1621,
    machineBody: 0x3d2f4a,
    machineGlass: 0x88c0d0,
    clawMetal: 0xc0c5ce,
    rope: 0x9aa0a6,
    toyColors: {
      sphere: 0xe07a5f,
      cube: 0x81b29a,
      star: 0xf2cc8f,
    },
    hudPrimary: 0xf4f1de,
    hudText: 0xffffff,
    lineWidth: 2,
  },
};
