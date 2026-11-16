import type { Circle, Rect, Vec2 } from './geometry';
import { TOY_LAYOUT, type ToySpawnDefinition } from './toyLayout';

/** Границы и геометрия, влияющие на правила захвата (не зависят от FPS и анимации). */
export interface ClawMachineGameplayConfig {
  readonly playArea: Rect;
  /** Безопасный отступ от краёв для центра клешни. */
  readonly clawTravelBounds: Rect;
  readonly clawHome: Vec2;
  readonly chute: Rect;
  readonly toyFloorLeftX: number;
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

export interface ClawMachineConfig {
  readonly gameplay: ClawMachineGameplayConfig;
  readonly presentation: ClawMachinePresentationConfig;
}

const PLAY_WIDTH = 480;
const PLAY_HEIGHT = 360;
const MARGIN = 24;
const CHUTE_WIDTH = PLAY_WIDTH / 5;
const TOY_RADIUS = 22;
const TOY_FLOOR_LEFT_X = 0;

export const CLAW_MACHINE_CONFIG: ClawMachineConfig = {
  gameplay: {
    playArea: { x: 0, y: 0, width: PLAY_WIDTH, height: PLAY_HEIGHT },
    clawTravelBounds: {
      x: MARGIN,
      y: MARGIN,
      width: PLAY_WIDTH - MARGIN * 2,
      height: PLAY_HEIGHT - MARGIN,
    },
    clawHome: { x: PLAY_WIDTH / 2, y: PLAY_HEIGHT * (2 / 3) },
    chute: {
      x: PLAY_WIDTH - CHUTE_WIDTH,
      y: PLAY_HEIGHT - 56,
      width: CHUTE_WIDTH,
      height: 48,
    },
    toyFloorLeftX: TOY_FLOOR_LEFT_X,
    grabDepthZ: 0,
    zRange: { min: 0, max: 220 },
    clawFootprint: {
      center: { x: 0, y: 0 },
      radius: 28,
    },
    toyFootprintRadius: TOY_RADIUS,
    initialToys: TOY_LAYOUT,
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
      delivering: 900,
      releasing: 400,
      presenting: 1200,
      returning: 800,
    },
    shortenedAnimationFactor: 0.55,
  },
};
