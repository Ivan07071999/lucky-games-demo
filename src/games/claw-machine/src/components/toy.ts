import { Sprite, type Texture } from 'pixi.js';

export const TOY_SIZE = 120;

export class ToySprite extends Sprite {
  private readonly normalScale: number;

  constructor(texture: Texture) {
    super(texture);
    this.anchor.set(0.5, 1);
    this.normalScale = TOY_SIZE / Math.max(texture.width, texture.height);
    this.scale.set(this.normalScale);
  }

  setHighlighted(highlighted: boolean): void {
    this.tint = highlighted ? 0xffe79b : 0xffffff;
    this.scale.set(this.normalScale * (highlighted ? 1.08 : 1));
  }
}
