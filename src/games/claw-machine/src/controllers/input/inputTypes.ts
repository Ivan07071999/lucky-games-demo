export type HudMoveDirection = 'left' | 'right' | 'up' | 'down';

export interface InputVector {
  readonly x: number;
  readonly y: number;
}

export interface InputControllerCallbacks {
  readonly onDirectionChange: (direction: InputVector) => void;
  readonly onDropRequested: () => void;
}

export type InputControllerOptions = InputControllerCallbacks;

export interface AxisBinding {
  readonly axis: 'x' | 'y';
  readonly value: number;
}
