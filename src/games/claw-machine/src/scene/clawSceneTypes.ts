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

export const DEFAULT_TOY_SAMPLES: ToyViewState[] = [
  { id: 't1', kind: 'sphere', x: 48, y: 72, z: 0, visible: true },
  { id: 't2', kind: 'cube', x: 240, y: 200, z: 0, visible: true },
  { id: 't3', kind: 'star', x: 360, y: 120, z: 0, visible: true },
  { id: 't4', kind: 'sphere', x: 120, y: 300, z: 0, visible: true },
  { id: 't5', kind: 'cube', x: 400, y: 320, z: 0, visible: true },
];
