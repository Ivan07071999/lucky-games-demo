import { Container, Graphics, Sprite, type FederatedPointerEvent, type Texture } from 'pixi.js';

export type DropButtonTextures = {
  base: Texture;
  cap: Texture;
};

type PressHandler = () => void;

const CAP_Y = -10;
const PRESSED_OFFSET_Y = 4;

export class DropButton extends Container {
  private readonly cap: Sprite;
  private readonly hitTarget = new Graphics();
  private pressHandler: PressHandler | null = null;
  private activePointerId: number | null = null;
  private enabled = false;

  constructor(textures: DropButtonTextures) {
    super();

    const base = new Sprite(textures.base);
    base.anchor.set(0.5);
    base.width = 126;
    base.height = 62;

    this.cap = new Sprite(textures.cap);
    this.cap.anchor.set(0.5);
    this.cap.position.y = CAP_Y;
    this.cap.width = 80;
    this.cap.height = 80;

    this.hitTarget.circle(0, -10, 42).fill({ color: 0xffffff, alpha: 0.001 });
    this.hitTarget.eventMode = 'none';
    this.hitTarget.cursor = 'pointer';
    this.hitTarget.on('pointerdown', this.press);
    this.hitTarget.on('pointerup', this.releaseAndTrigger);
    this.hitTarget.on('pointerupoutside', this.cancelPress);
    this.hitTarget.on('pointercancel', this.cancelPress);

    this.addChild(base, this.cap, this.hitTarget);
    this.alpha = 0.68;
  }

  setPressHandler(handler: PressHandler | null): void {
    this.pressHandler = handler;
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.hitTarget.eventMode = enabled ? 'static' : 'none';
    this.hitTarget.cursor = enabled ? 'pointer' : 'default';
    this.alpha = enabled ? 1 : 0.68;
    if (!enabled) this.reset();
  }

  private readonly press = (event: FederatedPointerEvent): void => {
    if (!this.enabled || this.activePointerId !== null || event.button !== 0) return;

    this.activePointerId = event.pointerId;
    this.cap.position.y = CAP_Y + PRESSED_OFFSET_Y;
    event.stopPropagation();
  };

  private readonly releaseAndTrigger = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;

    this.reset();
    this.pressHandler?.();
    event.stopPropagation();
  };

  private readonly cancelPress = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;
    this.reset();
  };

  private reset(): void {
    this.activePointerId = null;
    this.cap.position.y = CAP_Y;
  }
}
