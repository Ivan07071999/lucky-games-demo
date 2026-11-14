export type ClawMoveDirection = 'up' | 'down' | 'left' | 'right';

export type ToyKind = 'sphere' | 'cube' | 'star';

export type ToyViewState = {
  id: string;
  kind: ToyKind;
  x: number;
  y: number;
  z: number;
  visible: boolean;
};

export type ClawViewState = {
  x: number;
  y: number;
  z: number;
  open: boolean;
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
  onDirectionPress?: (direction: ClawMoveDirection) => void;
  onDirectionRelease?: (direction: ClawMoveDirection) => void;
};

export interface ClawSceneView {
  setHudActionHandlers(handlers: ClawHudActionHandlers): void;
  showPrize(kind: ToyKind): void;
  setPrizeProgress(progress: number): void;
  hidePrize(): void;
  updateClaw(state: ClawViewState): void;
  updateToys(toys: readonly ToyViewState[]): void;
  updateHud(state: ClawHudViewState): void;
}
