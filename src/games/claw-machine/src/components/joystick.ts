import { Container, Graphics, Sprite, type FederatedPointerEvent, type Texture } from 'pixi.js';

export type JoystickTextures = {
  gate: Texture;
  lever: Texture;
};

export type JoystickDirection = {
  x: number;
  y: number;
};

type DirectionHandler = (direction: JoystickDirection) => void;

const JOYSTICK_LAYOUT = {
  gate: { width: 115, height: 52.5 },
  lever: {
    pivotY: 2,
    width: 34,
    height: 84,
    travelX: 21,
    travelY: 12,
    tilt: 0.2,
    depthScale: 0.1,
  },
  hitArea: { x: -44, y: -80, width: 88, height: 95, radius: 32 },
  deadZone: 0.12,
  scale: 1.2,
} as const;

export class Joystick extends Container {
  private readonly lever: Sprite;
  private readonly hitTarget = new Graphics();
  private readonly neutralLeverScale: { x: number; y: number };
  private directionHandler: DirectionHandler | null = null;
  private activePointerId: number | null = null;
  private dragOffset = { x: 0, y: 0 };

  constructor(textures: JoystickTextures) {
    super();

    const gate = new Sprite(textures.gate);
    gate.anchor.set(0.5);
    gate.width = JOYSTICK_LAYOUT.gate.width;
    gate.height = JOYSTICK_LAYOUT.gate.height;

    this.lever = new Sprite(textures.lever);
    this.lever.anchor.set(0.5, 1);
    this.lever.position.set(0, JOYSTICK_LAYOUT.lever.pivotY);
    this.lever.width = JOYSTICK_LAYOUT.lever.width;
    this.lever.height = JOYSTICK_LAYOUT.lever.height;
    this.neutralLeverScale = {
      x: this.lever.scale.x,
      y: this.lever.scale.y,
    };

    this.hitTarget
      .roundRect(
        JOYSTICK_LAYOUT.hitArea.x,
        JOYSTICK_LAYOUT.hitArea.y,
        JOYSTICK_LAYOUT.hitArea.width,
        JOYSTICK_LAYOUT.hitArea.height,
        JOYSTICK_LAYOUT.hitArea.radius,
      )
      .fill({ color: 0xffffff, alpha: 0.001 });
    this.hitTarget.eventMode = 'none';
    this.hitTarget.cursor = 'grab';
    this.hitTarget.on('pointerdown', this.beginDrag);
    this.hitTarget.on('globalpointermove', this.moveDrag);
    this.hitTarget.on('pointerup', this.endDrag);
    this.hitTarget.on('pointerupoutside', this.endDrag);
    this.hitTarget.on('pointercancel', this.endDrag);

    this.addChild(gate, this.lever, this.hitTarget);
    this.alpha = 0.72;
    this.scale.set(JOYSTICK_LAYOUT.scale);
  }

  setDirectionHandler(handler: DirectionHandler | null): void {
    this.directionHandler = handler;
  }

  setEnabled(enabled: boolean): void {
    this.hitTarget.eventMode = enabled ? 'static' : 'none';
    this.hitTarget.cursor = enabled ? 'grab' : 'default';
    this.alpha = enabled ? 1 : 0.72;
    if (!enabled) this.resetHandle();
  }

  private readonly beginDrag = (event: FederatedPointerEvent): void => {
    if (this.activePointerId !== null || event.button !== 0) return;

    const pointer = this.toLocal(event.global);
    this.activePointerId = event.pointerId;
    this.dragOffset = {
      x: pointer.x,
      y: pointer.y - JOYSTICK_LAYOUT.lever.pivotY,
    };
    this.hitTarget.cursor = 'grabbing';
    event.stopPropagation();
  };

  private readonly moveDrag = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;

    const pointer = this.toLocal(event.global);
    const x = (pointer.x - this.dragOffset.x) / JOYSTICK_LAYOUT.lever.travelX;
    const y =
      (pointer.y - this.dragOffset.y - JOYSTICK_LAYOUT.lever.pivotY) /
      JOYSTICK_LAYOUT.lever.travelY;
    const length = Math.hypot(x, y);
    const scale = length > 1 ? 1 / length : 1;
    const normalizedX = x * scale;
    const normalizedY = y * scale;
    const active = Math.hypot(normalizedX, normalizedY) >= JOYSTICK_LAYOUT.deadZone;
    const direction = active ? { x: normalizedX, y: normalizedY } : { x: 0, y: 0 };

    this.lever.rotation = direction.x * JOYSTICK_LAYOUT.lever.tilt;
    this.lever.scale.set(
      this.neutralLeverScale.x,
      this.neutralLeverScale.y * (1 - direction.y * JOYSTICK_LAYOUT.lever.depthScale),
    );
    this.directionHandler?.(direction);
  };

  private readonly endDrag = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.hitTarget.cursor = 'grab';
    this.resetHandle();
  };

  private resetHandle(): void {
    this.activePointerId = null;
    this.lever.rotation = 0;
    this.lever.scale.set(this.neutralLeverScale.x, this.neutralLeverScale.y);
    this.directionHandler?.({ x: 0, y: 0 });
  }
}
