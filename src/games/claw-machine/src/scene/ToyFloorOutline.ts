import { Graphics } from 'pixi.js';

const FLOOR_OUTLINE = [-240, 180, 225, 170, 250, 194, 140, 194, 175, 237, -120, 250];

export class ToyFloorOutline extends Graphics {
  constructor() {
    super();

    this.poly(FLOOR_OUTLINE).stroke({
      color: 0xffffff,
      width: 2,
      alpha: 0.9,
    });
  }
}
