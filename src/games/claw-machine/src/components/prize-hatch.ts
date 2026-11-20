import { Container, Rectangle, Sprite, Texture, type DestroyOptions } from 'pixi.js';
import { clamp, type ToyKind } from '../config';
import { PrizeHatchDoor } from './prize-hatch-door';
import { choosePrizeLanding, PRIZE_FLOOR_Y, PRIZE_MAX_X, type PrizeLanding } from './prize-pile';

export type PrizeHatchTextures = {
  frame: Texture;
  door: Texture;
};

const HATCH_LAYOUT = {
  scale: 2,
  frameWidth: 164 * 2,
  frameHeight: 118 * 2,
  topFrameHeightRatio: 0.23,
  toySize: 120,
  toyStartY: 58,
} as const;

const PRIZE_ANIMATION = {
  doorOpenEnd: 0.2,
  doorCloseStart: 0.76,
  doorCloseDuration: 0.24,
  prizeAppearAt: 0.16,
  fallStart: 0.16,
  fallDuration: 0.61,
  rollStart: 0.73,
  rollDuration: 0.27,
  entryXRatio: 0.35,
  rollLift: 8,
  initialRotation: -0.1,
  rollTilt: 0.25,
} as const;

export const PRIZE_FLOOR_BOUNDS = {
  right: PRIZE_MAX_X + HATCH_LAYOUT.toySize * 0.65,
  bottom: PRIZE_FLOOR_Y + 6 + HATCH_LAYOUT.toySize * 0.2,
} as const;

function easeOutCubic(value: number): number {
  return 1 - (1 - value) ** 3;
}

function easeInCubic(value: number): number {
  return value ** 3;
}

function createTopFrame(frameTexture: Texture): { sprite: Sprite; texture: Texture } {
  const sourceFrame = frameTexture.frame;
  const cropHeight = sourceFrame.height * HATCH_LAYOUT.topFrameHeightRatio;
  const texture = new Texture({
    source: frameTexture.source,
    frame: new Rectangle(sourceFrame.x, sourceFrame.y, sourceFrame.width, cropHeight),
  });
  const sprite = new Sprite(texture);

  sprite.anchor.set(0.5, 0);
  sprite.position.y = -HATCH_LAYOUT.frameHeight / 2;
  sprite.width = HATCH_LAYOUT.frameWidth;
  sprite.height = HATCH_LAYOUT.frameHeight * HATCH_LAYOUT.topFrameHeightRatio;

  return { sprite, texture };
}

export class PrizeHatch extends Container {
  private readonly door: PrizeHatchDoor;
  private readonly prize = new Sprite();
  private readonly floorPrizes = new Container();
  private readonly topFrame: Sprite;
  private readonly topFrameTexture: Texture;
  private readonly toyTextures: Readonly<Record<ToyKind, Texture>>;
  private prizeSettled = false;
  private landing: PrizeLanding | null = null;

  constructor(textures: PrizeHatchTextures, toyTextures: Readonly<Record<ToyKind, Texture>>) {
    super();
    this.toyTextures = toyTextures;

    const frame = new Sprite(textures.frame);
    frame.anchor.set(0.5);
    frame.width = HATCH_LAYOUT.frameWidth;
    frame.height = HATCH_LAYOUT.frameHeight;
    const topFrame = createTopFrame(textures.frame);
    this.topFrame = topFrame.sprite;
    this.topFrameTexture = topFrame.texture;

    this.prize.anchor.set(0.5, 1);
    this.prize.visible = false;
    this.floorPrizes.sortableChildren = true;

    this.door = new PrizeHatchDoor(textures.door);

    this.addChild(frame, this.prize, this.floorPrizes, this.topFrame, this.door);
  }

  showPrize(kind: ToyKind): void {
    this.prizeSettled = false;
    this.landing = choosePrizeLanding(this.floorPrizes.children);
    const texture = this.toyTextures[kind];
    this.prize.texture = texture;
    this.prize.scale.set(HATCH_LAYOUT.toySize / Math.max(texture.width, texture.height));
    this.prize.position.set(0, HATCH_LAYOUT.toyStartY);
    this.prize.rotation = PRIZE_ANIMATION.initialRotation;
    this.prize.alpha = 0;
    this.prize.visible = true;
    this.setProgress(0);
  }

  setProgress(progress: number): void {
    const normalized = clamp(progress, 0, 1);
    const opening = easeOutCubic(clamp(normalized / PRIZE_ANIMATION.doorOpenEnd, 0, 1));
    const closing = easeInCubic(
      clamp(
        (normalized - PRIZE_ANIMATION.doorCloseStart) / PRIZE_ANIMATION.doorCloseDuration,
        0,
        1,
      ),
    );
    const doorOpen = opening * (1 - closing);
    this.door.setOpen(doorOpen);

    if (!this.prize.visible || !this.landing) return;

    const fall = easeInCubic(
      clamp((normalized - PRIZE_ANIMATION.fallStart) / PRIZE_ANIMATION.fallDuration, 0, 1),
    );
    const roll = easeOutCubic(
      clamp((normalized - PRIZE_ANIMATION.rollStart) / PRIZE_ANIMATION.rollDuration, 0, 1),
    );
    const entryX = this.landing.x * PRIZE_ANIMATION.entryXRatio;
    this.prize.position.set(
      entryX * fall + (this.landing.x - entryX) * roll,
      HATCH_LAYOUT.toyStartY +
        (this.landing.y - HATCH_LAYOUT.toyStartY) * fall -
        Math.sin(roll * Math.PI) * PRIZE_ANIMATION.rollLift,
    );
    const rollTilt =
      Math.sin(roll * Math.PI) * Math.sign(this.landing.x) * PRIZE_ANIMATION.rollTilt;
    this.prize.rotation =
      PRIZE_ANIMATION.initialRotation +
      (this.landing.rotation - PRIZE_ANIMATION.initialRotation) * roll +
      rollTilt;
    this.prize.alpha = normalized < PRIZE_ANIMATION.prizeAppearAt ? 0 : 1;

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

  destroy(options?: DestroyOptions): void {
    this.topFrame.texture = Texture.EMPTY;
    super.destroy(options);
    this.topFrameTexture.destroy(false);
  }
}
