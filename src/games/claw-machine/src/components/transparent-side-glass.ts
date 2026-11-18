import { Container, Graphics, Sprite, type Texture } from 'pixi.js';

const SIDE_GLASS_LAYOUT = {
  x: -205,
  y: -85,
  width: 299,
  height: 747,
} as const;

const SIDE_GLASS_MASK = [-295, -410, -155, -410, -155, 248, -295, 130] as const;

export class TransparentSideGlass extends Container {
  constructor(texture: Texture) {
    super();

    const glass = new Sprite(texture);
    glass.anchor.set(0.5);
    glass.position.set(SIDE_GLASS_LAYOUT.x, SIDE_GLASS_LAYOUT.y);
    glass.width = SIDE_GLASS_LAYOUT.width;
    glass.height = SIDE_GLASS_LAYOUT.height;
    glass.scale.x *= -1;

    const openingMask = new Graphics().poly([...SIDE_GLASS_MASK]).fill(0xffffff);
    glass.mask = openingMask;
    this.addChild(glass, openingMask);
  }
}
