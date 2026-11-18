import { Container, Sprite, type Texture } from 'pixi.js';
import { clamp, type ToyKind } from '../config';

export type PrizeHatchTextures = {
  frame: Texture;
  door: Texture;
};

const HATCH_SCALE = 2;
const FRAME_WIDTH = 164 * HATCH_SCALE;
const FRAME_HEIGHT = 118 * HATCH_SCALE;
const DOOR_WIDTH = 122 * HATCH_SCALE;
const DOOR_HEIGHT = 91 * HATCH_SCALE;
const DOOR_TOP = -40 * HATCH_SCALE;
const TOY_SIZE = 92;
const TOY_START_Y = 12;
const TOY_FLOOR_Y = 225;

function easeOutCubic(value: number): number {
  return 1 - (1 - value) ** 3;
}

function easeInCubic(value: number): number {
  return value ** 3;
}

export class PrizeHatch extends Container {
  private readonly door: Sprite;
  private readonly prize = new Sprite();
  private readonly toyTextures: Readonly<Record<ToyKind, Texture>>;
  private readonly closedDoorScaleY: number;

  constructor(textures: PrizeHatchTextures, toyTextures: Readonly<Record<ToyKind, Texture>>) {
    super();
    this.toyTextures = toyTextures;

    const frame = new Sprite(textures.frame);
    frame.anchor.set(0.5);
    frame.width = FRAME_WIDTH;
    frame.height = FRAME_HEIGHT;

    this.prize.anchor.set(0.5, 1);
    this.prize.visible = false;

    this.door = new Sprite(textures.door);
    this.door.anchor.set(0.5, 0);
    this.door.position.y = DOOR_TOP;
    this.door.width = DOOR_WIDTH;
    this.door.height = DOOR_HEIGHT;
    this.closedDoorScaleY = this.door.scale.y;

    this.addChild(frame, this.prize, this.door);
  }

  showPrize(kind: ToyKind): void {
    const texture = this.toyTextures[kind];
    this.prize.texture = texture;
    this.prize.scale.set(TOY_SIZE / Math.max(texture.width, texture.height));
    this.prize.position.set(0, TOY_START_Y);
    this.prize.rotation = -0.1;
    this.prize.alpha = 0;
    this.prize.visible = true;
    this.setProgress(0);
  }

  setProgress(progress: number): void {
    const normalized = clamp(progress, 0, 1);
    const opening = easeOutCubic(clamp(normalized / 0.2, 0, 1));
    const closing = easeInCubic(clamp((normalized - 0.76) / 0.24, 0, 1));
    const doorOpen = opening * (1 - closing);
    this.door.scale.y = this.closedDoorScaleY * (1 - doorOpen * 0.92);

    if (!this.prize.visible) return;

    const fall = easeInCubic(clamp((normalized - 0.16) / 0.62, 0, 1));
    const landing = clamp((normalized - 0.78) / 0.14, 0, 1);
    const bounce = Math.sin(landing * Math.PI) * 16;
    this.prize.position.set(
      Math.sin(fall * Math.PI) * 10,
      TOY_START_Y + (TOY_FLOOR_Y - TOY_START_Y) * fall - bounce,
    );
    this.prize.rotation = -0.1 + fall * 0.48 - Math.sin(landing * Math.PI) * 0.14;
    this.prize.alpha = normalized < 0.16 ? 0 : normalized > 0.94 ? (1 - normalized) / 0.06 : 1;
  }

  hidePrize(): void {
    this.prize.visible = false;
    this.prize.alpha = 0;
    this.door.scale.y = this.closedDoorScaleY;
  }
}
