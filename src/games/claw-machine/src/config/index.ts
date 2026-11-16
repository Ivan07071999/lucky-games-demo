export {
  CLAW_MACHINE_CONFIG,
  type ClawMachineConfig,
  type ClawMachineGameplayConfig,
  type ClawMachinePresentationConfig,
} from './gameConfig';
export { TOY_LAYOUT, type ToyKind, type ToySpawnDefinition } from './toyLayout';
export { clampToPlayArea } from './coordinates';
export {
  clamp,
  circlesOverlap,
  distanceSquared,
  rectCenter,
  type Circle,
  type Rect,
  type Vec2,
} from './geometry';
