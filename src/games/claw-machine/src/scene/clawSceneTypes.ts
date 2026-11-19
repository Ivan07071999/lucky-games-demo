export type ClawMoveDirection = 'up' | 'down' | 'left' | 'right';

export type ClawDirectionVector = {
  x: number;
  y: number;
};

export type ToyKind = import('../config').ToyKind;

export type ToyViewState = {
  id: string;
  kind: ToyKind;
  x: number;
  y: number;
  z: number;
  height: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
  visible: boolean;
  carried: boolean;
  highlighted: boolean;
  inFrontOfGlass: boolean;
};

export type ClawViewState = {
  x: number;
  y: number;
  z: number;
  open: boolean;
  swayX?: number;
};

export type ClawHudViewState = {
  score: number;
  resultText: string;
  dropEnabled: boolean;
  directionsEnabled: boolean;
  activeDirection: ClawMoveDirection | null;
};

export type ClawHudActionHandlers = {
  onDrop?: () => void;
  onReset?: () => void;
  onDirectionPress?: (direction: ClawMoveDirection) => void;
  onDirectionRelease?: (direction: ClawMoveDirection) => void;
  onJoystickMove?: (direction: ClawDirectionVector) => void;
};

export interface ClawSceneMotionView {
  updateClaw(state: ClawViewState): void;
  updateToys(toys: readonly ToyViewState[]): void;
}

export interface ClawHudView {
  setHudActionHandlers(handlers: ClawHudActionHandlers): void;
  updateHud(state: ClawHudViewState): void;
}

export interface ClawPrizeView {
  showPrize(kind: ToyKind): void;
  setPrizeProgress(progress: number): void;
  hidePrize(): void;
}

export interface ClawSceneView extends ClawSceneMotionView, ClawHudView, ClawPrizeView {}
