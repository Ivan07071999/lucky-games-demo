import { Sprite, type Texture } from 'pixi.js';

const TOY_SIZE = 140;

export class ToySprite extends Sprite {
  constructor(texture: Texture) {
    super(texture);
    this.anchor.set(0.5);
    this.scale.set(TOY_SIZE / Math.max(texture.width, texture.height));
  }
}
