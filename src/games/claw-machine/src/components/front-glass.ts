import { Container, Graphics, Sprite, type Texture } from 'pixi.js';

// Размер учитывает прозрачные поля PNG: видимая рамка занимает проём автомата.
const FRONT_GLASS_LAYOUT = {
  x: 64,
  y: -46,
  width: 600,
  height: 884,
} as const;

const FRONT_GLASS_MASK = {
  x: -155,
  y: -480,
  width: 435,
  height: 700,
} as const;

export class FrontGlass extends Container {
  constructor(texture: Texture) {
    super();

    const glass = new Sprite(texture);
    glass.anchor.set(0.5);
    glass.position.set(FRONT_GLASS_LAYOUT.x, FRONT_GLASS_LAYOUT.y);
    glass.width = FRONT_GLASS_LAYOUT.width;
    glass.height = FRONT_GLASS_LAYOUT.height;

    const openingMask = new Graphics()
      .rect(FRONT_GLASS_MASK.x, FRONT_GLASS_MASK.y, FRONT_GLASS_MASK.width, FRONT_GLASS_MASK.height)
      .fill(0xffffff);

    glass.mask = openingMask;
    this.addChild(glass, openingMask);
  }
}
