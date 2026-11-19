import { PerspectiveMesh, type Texture } from 'pixi.js';

const HALF_WIDTH = 122;
const TOP_Y = -70;
const BOTTOM_Y = 76;
const MAX_OPEN_ANGLE = Math.PI * 0.43;
const OUTWARD_DEPTH = 26;
const PERSPECTIVE_WIDTH = 0.18;

export class PrizeHatchDoor extends PerspectiveMesh {
  constructor(texture: Texture) {
    super({
      texture,
      verticesX: 8,
      verticesY: 8,
      x0: -HALF_WIDTH,
      y0: TOP_Y,
      x1: HALF_WIDTH,
      y1: TOP_Y,
      x2: HALF_WIDTH,
      y2: BOTTOM_Y,
      x3: -HALF_WIDTH,
      y3: BOTTOM_Y,
    });
  }

  setOpen(amount: number): void {
    const angle = amount * MAX_OPEN_ANGLE;
    const bottomY = TOP_Y + (BOTTOM_Y - TOP_Y) * Math.cos(angle) + OUTWARD_DEPTH * Math.sin(angle);
    const bottomHalfWidth = HALF_WIDTH * (1 + PERSPECTIVE_WIDTH * Math.sin(angle));

    this.setCorners(
      -HALF_WIDTH,
      TOP_Y,
      HALF_WIDTH,
      TOP_Y,
      bottomHalfWidth,
      bottomY,
      -bottomHalfWidth,
      bottomY,
    );
  }
}
