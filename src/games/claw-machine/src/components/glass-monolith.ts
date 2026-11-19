import { Container, Graphics, Sprite, type Texture } from 'pixi.js';

export type GlassTextures = {
  front: Texture;
  right: Texture;
};

// Боковая панель стоит за передним стеклом и уходит в глубину вправо.
const FRONT = { x: -281, y: -475, width: 498, height: 680 };
const SIDE = { x: -265, y: -400, width: 170, height: 760 };

function panel(texture: Texture, layout: typeof FRONT): Sprite {
  const sprite = new Sprite(texture);
  sprite.position.set(layout.x, layout.y);
  sprite.width = layout.width;
  sprite.height = layout.height;
  return sprite;
}

export class GlassMonolith extends Container {
  readonly sideOverlay = new Container();

  constructor(textures: GlassTextures) {
    super();
    const floorVoid = new Graphics()
      .poly([-265, 140, 175, 140, 350, 320, -110, 330])
      .fill({ color: 0x0e0815, alpha: 0.96 })
      .poly([-220, 180, 160, 180, 100, 315, -150, 315])
      .fill({ color: 0x030207, alpha: 0.9 });
    const leftGlass = panel(textures.right, SIDE);
    const frontGlass = panel(textures.front, FRONT);
    this.addChild(floorVoid, frontGlass);
    this.sideOverlay.addChild(leftGlass);
    this.scale.set(0.25);
    this.sideOverlay.scale.set(0.25);
  }
}
