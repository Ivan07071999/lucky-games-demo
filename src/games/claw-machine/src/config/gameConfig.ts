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
  readonly clawAccelerationUnitsPerSecondSquared: number;
  readonly clawBrakeUnitsPerSecondSquared: number;
  readonly clawDescendSpeedUnitsPerSecond: number;
  readonly prizeDropDurationMs: number;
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
const TOY_KINDS: readonly ToyKind[] = ['sphere', 'cube', 'star'];

function createToyPile(): ToySpawnDefinition[] {
  const rows = [PLAY_HEIGHT - 92, PLAY_HEIGHT - 58, PLAY_HEIGHT - 24];
  const firstX = PLAY_WIDTH / 5 + 26;

  return rows.flatMap((y, row) =>
    Array.from({ length: 10 }, (_, column) => ({
      id: `toy-${row + 1}-${column + 1}`,
      kind: TOY_KINDS[(row + column) % TOY_KINDS.length],
      x: firstX + column * 35 + (row % 2) * 16,
      y,
    })),
  );
}

export const CLAW_MACHINE_CONFIG: ClawMachineConfig = {
  gameplay: {
    playArea: { x: 0, y: 0, width: PLAY_WIDTH, height: PLAY_HEIGHT },
    clawTravelBounds: {
      x: MARGIN,
      y: MARGIN,
      width: PLAY_WIDTH - MARGIN * 2,
      height: PLAY_HEIGHT - MARGIN * 2,
    },
    clawHome: { x: PLAY_WIDTH / 2, y: PLAY_HEIGHT * (2 / 3) },
    chute: {
      x: 0,
      y: PLAY_HEIGHT - 56,
      width: PLAY_WIDTH / 5,
      height: 48,
    },
    grabDepthZ: 0,
    zRange: { min: 0, max: 220 },
    clawFootprint: {
      center: { x: 0, y: 0 },
      radius: 28,
    },
    toyFootprintRadius: 22,
    initialToys: createToyPile(),
  },
  presentation: {
    clawMoveSpeedUnitsPerSecond: 180,
    clawAccelerationUnitsPerSecondSquared: 2400,
    clawBrakeUnitsPerSecondSquared: 3600,
    clawDescendSpeedUnitsPerSecond: 140,
    prizeDropDurationMs: 750,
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
