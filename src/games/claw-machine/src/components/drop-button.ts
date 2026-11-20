import { Container, Graphics, Sprite, type FederatedPointerEvent, type Texture } from 'pixi.js';

export type DropButtonTextures = {
  base: Texture;
  cap: Texture;
};

type PressHandler = () => void;

const DROP_BUTTON_LAYOUT = {
  base: { width: 126, height: 62 },
  cap: { x: 0, y: -5, width: 60, height: 40 },
  hitArea: { x: 0, y: -10, radius: 42 },
  pressedOffsetY: 4,
} as const;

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
    base.width = DROP_BUTTON_LAYOUT.base.width;
    base.height = DROP_BUTTON_LAYOUT.base.height;

    this.cap = new Sprite(textures.cap);
    this.cap.anchor.set(0.5);
    this.cap.position.set(DROP_BUTTON_LAYOUT.cap.x, DROP_BUTTON_LAYOUT.cap.y);
    this.cap.width = DROP_BUTTON_LAYOUT.cap.width;
    this.cap.height = DROP_BUTTON_LAYOUT.cap.height;

    this.hitTarget
      .circle(
        DROP_BUTTON_LAYOUT.hitArea.x,
        DROP_BUTTON_LAYOUT.hitArea.y,
        DROP_BUTTON_LAYOUT.hitArea.radius,
      )
      .fill({ color: 0xffffff, alpha: 0.001 });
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
    this.cap.position.y = DROP_BUTTON_LAYOUT.cap.y + DROP_BUTTON_LAYOUT.pressedOffsetY;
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
    this.cap.position.y = DROP_BUTTON_LAYOUT.cap.y;
  }
}
