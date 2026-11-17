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
const CONNECTOR_PIVOT_Y = 2060;
const CONNECTOR_OFFSET_Y = -31;

function makePart(texture: Texture, pivotX: number, pivotY: number): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(pivotX / texture.width, pivotY / texture.height);
  sprite.scale.set(PART_SCALE);
  return sprite;
}

export class Claw extends Container {
  private readonly connector: Sprite;
  private readonly head = new Container();
  private readonly leftArm: Sprite;
  private readonly rightArm: Sprite;
  private readonly rearProng: Sprite;

  constructor(textures: ClawTextures) {
    super();

    // Центр контейнера совпадает с центром корпуса хваталки.
    this.connector = makePart(textures.connector, 362, CONNECTOR_PIVOT_Y);
    this.connector.position.set(0, CONNECTOR_OFFSET_Y);

    this.leftArm = makePart(textures.bronzeRivet, 650, 400);
    this.leftArm.position.set(-29, 8);

    this.rightArm = makePart(textures.bronzePivot, 690, 350);
    this.rightArm.scale.x *= -1;
    this.rightArm.position.set(29, 8);

    this.rearProng = makePart(textures.prong, 515, 515);
    this.rearProng.position.set(0, 19);

    const hub = makePart(textures.hub, 765, 475);
    this.scale.set(0.7);

    this.head.addChild(this.leftArm, this.rightArm, this.rearProng, hub);
    this.addChild(this.connector, this.head);
    this.setOpen(true);
  }

  setSway(offsetX: number): void {
    this.head.position.x = offsetX / this.scale.x;
    this.connector.position.x = this.head.position.x;
  }

  connectToCeiling(ceilingY: number): void {
    const connectorBottomY = this.position.y + CONNECTOR_OFFSET_Y * this.scale.y;
    const height = connectorBottomY - ceilingY;
    const offsetX = this.head.position.x * this.scale.x;
    const length = Math.hypot(offsetX, height);
    this.connector.scale.y = Math.max(0, length / (CONNECTOR_PIVOT_Y * this.scale.y));
    this.connector.rotation = Math.atan2(-offsetX, height);
  }

  setOpen(open: boolean): void {
    this.leftArm.rotation = open ? OPEN_ANGLE : CLOSED_ANGLE;
    this.rightArm.rotation = open ? -OPEN_ANGLE : -CLOSED_ANGLE;
  }

  setCarrying(carrying: boolean): void {
    this.rearProng.visible = !carrying;
  }
}
