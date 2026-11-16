import { Container, Sprite, type Texture } from 'pixi.js';

export type MachineTextures = {
  cabinetBody: Texture;
  roof: Texture;
  rack1: Texture;
  rack2: Texture;
  rack3: Texture;
  rack4: Texture;
};

const layout = {
  body: { x: 0, y: 380, scale: 1 },
  roof: { x: -10, y: -545, scale: 0.47 },
  frontLeft: { x: -155, y: -210, scale: 0.43 },
  frontRight: { x: 275, y: -215, scale: 0.43 },
  backLeft: { x: -280, y: -135, scale: 0.35 },
  backRight: { x: 190, y: -190, scale: 0.35 },
} as const;

function part(texture: Texture, position: { x: number; y: number; scale: number }): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(0.5);
  sprite.position.set(position.x, position.y);
  sprite.scale.set(position.scale);
  return sprite;
}

export class MachineCabinet extends Container {
  readonly interior = new Container();

  constructor(textures: MachineTextures) {
    super();
    this.addChild(
      part(textures.cabinetBody, layout.body),
      part(textures.rack2, layout.backLeft),
      part(textures.rack4, layout.backRight),
      this.interior,
      part(textures.rack1, layout.frontLeft),
      part(textures.rack3, layout.frontRight),
      part(textures.roof, layout.roof),
    );
  }
}
