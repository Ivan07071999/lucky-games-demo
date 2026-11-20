import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import { clamp, type ToyKind } from '../config';
import { PrizeHatchDoor } from './prize-hatch-door';
import { choosePrizeLanding, PRIZE_FLOOR_Y, PRIZE_MAX_X, type PrizeLanding } from './prize-pile';

export type PrizeHatchTextures = {
  frame: Texture;
  door: Texture;
};

const HATCH_SCALE = 2;
const FRAME_WIDTH = 164 * HATCH_SCALE;
const FRAME_HEIGHT = 118 * HATCH_SCALE;
const TOP_FRAME_HEIGHT_RATIO = 0.23;
const TOY_SIZE = 120;
const TOY_START_Y = 58;

// Габариты выпавших игрушек относительно центра люка, включая их поворот.
export const PRIZE_FLOOR_BOUNDS = {
  right: PRIZE_MAX_X + TOY_SIZE * 0.65,
  bottom: PRIZE_FLOOR_Y + 6 + TOY_SIZE * 0.2,
} as const;

function easeOutCubic(value: number): number {
  return 1 - (1 - value) ** 3;
}

function easeInCubic(value: number): number {
  return value ** 3;
}

function createTopFrame(frameTexture: Texture): Sprite {
  const sourceFrame = frameTexture.frame;
  const cropHeight = sourceFrame.height * TOP_FRAME_HEIGHT_RATIO;
  const texture = new Texture({
    source: frameTexture.source,
    frame: new Rectangle(sourceFrame.x, sourceFrame.y, sourceFrame.width, cropHeight),
  });
  const topFrame = new Sprite(texture);

  topFrame.anchor.set(0.5, 0);
  topFrame.position.y = -FRAME_HEIGHT / 2;
  topFrame.width = FRAME_WIDTH;
  topFrame.height = FRAME_HEIGHT * TOP_FRAME_HEIGHT_RATIO;

  return topFrame;
}

export class PrizeHatch extends Container {
  private readonly door: PrizeHatchDoor;
  private readonly prize = new Sprite();
  private readonly floorPrizes = new Container();
  private readonly toyTextures: Readonly<Record<ToyKind, Texture>>;
  private prizeSettled = false;
  private landing: PrizeLanding | null = null;

  constructor(textures: PrizeHatchTextures, toyTextures: Readonly<Record<ToyKind, Texture>>) {
    super();
    this.toyTextures = toyTextures;

    const frame = new Sprite(textures.frame);
    frame.anchor.set(0.5);
    frame.width = FRAME_WIDTH;
    frame.height = FRAME_HEIGHT;
    const topFrame = createTopFrame(textures.frame);

    this.prize.anchor.set(0.5, 1);
    this.prize.visible = false;
    this.floorPrizes.sortableChildren = true;

    this.door = new PrizeHatchDoor(textures.door);

    this.addChild(frame, this.prize, this.floorPrizes, topFrame, this.door);
  }

  showPrize(kind: ToyKind): void {
    this.prizeSettled = false;
    this.landing = choosePrizeLanding(this.floorPrizes.children);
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
    this.door.setOpen(doorOpen);

    if (!this.prize.visible || !this.landing) return;

    const fall = easeInCubic(clamp((normalized - 0.16) / 0.61, 0, 1));
    const roll = easeOutCubic(clamp((normalized - 0.73) / 0.27, 0, 1));
    const entryX = this.landing.x * 0.35;
    this.prize.position.set(
      entryX * fall + (this.landing.x - entryX) * roll,
      TOY_START_Y + (this.landing.y - TOY_START_Y) * fall - Math.sin(roll * Math.PI) * 8,
    );
    const rollTilt = Math.sin(roll * Math.PI) * Math.sign(this.landing.x) * 0.25;
    this.prize.rotation = -0.1 + (this.landing.rotation + 0.1) * roll + rollTilt;
    this.prize.alpha = normalized < 0.16 ? 0 : 1;

    if (normalized === 1 && !this.prizeSettled) {
      const settledPrize = new Sprite(this.prize.texture);
      settledPrize.anchor.set(0.5, 1);
      settledPrize.scale.copyFrom(this.prize.scale);
      settledPrize.position.copyFrom(this.prize.position);
      settledPrize.rotation = this.prize.rotation;
      settledPrize.zIndex = settledPrize.y;
      this.floorPrizes.addChild(settledPrize);
      this.prizeSettled = true;
      this.prize.visible = false;
    }
  }

  hidePrize(): void {
    this.prize.visible = false;
    this.prize.alpha = 0;
    this.door.setOpen(0);
  }

  reset(): void {
    this.floorPrizes.removeChildren().forEach((prize) => prize.destroy());
    this.prizeSettled = false;
    this.landing = null;
    this.hidePrize();
  }
}
