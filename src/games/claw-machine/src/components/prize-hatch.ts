import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { clamp, type ToyKind } from '../config';
import { PrizeHatchDoor } from './prize-hatch-door';
import { choosePrizeLanding, type PrizeLanding } from './prize-pile';

export type PrizeHatchTextures = {
  frame: Texture;
  door: Texture;
};

const HATCH_SCALE = 2;
const FRAME_WIDTH = 164 * HATCH_SCALE;
const FRAME_HEIGHT = 118 * HATCH_SCALE;
const TOY_SIZE = 120;
const TOY_START_Y = 22;
const FLOOR_VISIBLE_FROM_Y = 76;
const FLOOR_MASK_HALF_WIDTH = 340;

function easeOutCubic(value: number): number {
  return 1 - (1 - value) ** 3;
}

function easeInCubic(value: number): number {
  return value ** 3;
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

    this.prize.anchor.set(0.5, 1);
    this.prize.visible = false;
    this.floorPrizes.sortableChildren = true;

    const prizeMask = new Graphics()
      .roundRect(-116, -62, 232, 137, 14)
      .rect(-FLOOR_MASK_HALF_WIDTH, FLOOR_VISIBLE_FROM_Y, FLOOR_MASK_HALF_WIDTH * 2, 300)
      .fill(0xffffff);
    const floorMask = new Graphics()
      .rect(-FLOOR_MASK_HALF_WIDTH, FLOOR_VISIBLE_FROM_Y, FLOOR_MASK_HALF_WIDTH * 2, 300)
      .fill(0xffffff);
    this.prize.mask = prizeMask;
    this.floorPrizes.mask = floorMask;

    this.door = new PrizeHatchDoor(textures.door);

    this.addChild(frame, this.prize, this.door, this.floorPrizes, prizeMask, floorMask);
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
