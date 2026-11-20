import { Sprite, type Texture } from 'pixi.js';

const HALF_WIDTH = 122;
const TOP_Y = -70;
const BOTTOM_Y = 76;
const MIN_FORESHORTENING = 0.18;

export class PrizeHatchDoor extends Sprite {
  constructor(texture: Texture) {
    super(texture);
    this.anchor.set(0.5, 0);
    this.position.y = TOP_Y;
    this.scale.set((HALF_WIDTH * 2) / texture.width, (BOTTOM_Y - TOP_Y) / texture.height);
  }

  setOpen(amount: number): void {
    const foreshortening = 1 - (1 - MIN_FORESHORTENING) * amount;

    // Верхняя кромка остаётся на шарнире, а нижняя поднимается строго вверх без наклона.
    this.position.set(0, TOP_Y);
    this.rotation = 0;
    this.scale.set(
      (HALF_WIDTH * 2) / this.texture.width,
      ((BOTTOM_Y - TOP_Y) / this.texture.height) * foreshortening,
    );
  }
}
