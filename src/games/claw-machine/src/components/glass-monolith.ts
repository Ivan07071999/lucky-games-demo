import { Container, Sprite, type Texture } from 'pixi.js';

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
  constructor(textures: GlassTextures) {
    super();
    const leftGlass = panel(textures.right, SIDE);
    const frontGlass = panel(textures.front, FRONT);
    this.addChild(leftGlass, frontGlass);
    this.scale.set(0.2);
  }
}
