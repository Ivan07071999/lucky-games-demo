import { Container, Sprite, type Texture } from 'pixi.js';

export type ClawTextures = {
  connector: Texture;
  hub: Texture;
  bronzePivot: Texture;
  bronzeRivet: Texture;
  prong: Texture;
};

const PART_SCALE = 0.14;
const OPEN_ANGLE = 0.18;
const CLOSED_ANGLE = -0.05;

function makePart(texture: Texture, pivotX: number, pivotY: number): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(pivotX / texture.width, pivotY / texture.height);
  sprite.scale.set(PART_SCALE);
  return sprite;
}

export class Claw extends Container {
  private readonly leftArm: Sprite;
  private readonly rightArm: Sprite;

  constructor(textures: ClawTextures) {
    super();

    // Центр контейнера совпадает с центром корпуса хваталки.
    const connector = makePart(textures.connector, 362, 2060);
    connector.position.set(0, -31);
    connector.scale.y = 0.05;

    this.leftArm = makePart(textures.bronzeRivet, 650, 400);
    this.leftArm.position.set(-29, 8);

    this.rightArm = makePart(textures.bronzePivot, 690, 350);
    this.rightArm.scale.x *= -1;
    this.rightArm.position.set(29, 8);

    const frontProng = makePart(textures.prong, 515, 515);
    frontProng.position.set(0, 19);

    const hub = makePart(textures.hub, 765, 475);
    this.scale.set(0.7);

    this.addChild(connector, this.leftArm, this.rightArm, frontProng, hub);
    this.setOpen(true);
  }

  setOpen(open: boolean): void {
    this.leftArm.rotation = open ? OPEN_ANGLE : CLOSED_ANGLE;
    this.rightArm.rotation = open ? -OPEN_ANGLE : -CLOSED_ANGLE;
  }
}
