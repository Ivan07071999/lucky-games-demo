import { Container, Sprite, type Texture } from 'pixi.js';
import { Claw, type ClawTextures } from '../components/claw';
import { DropButton, type DropButtonTextures } from '../components/drop-button';
import { FrontGlass } from '../components/front-glass';
import { GlassMonolith, type GlassTextures } from '../components/glass-monolith';
import { Joystick, type JoystickTextures } from '../components/joystick';
import { MachineCabinet, type MachineTextures } from '../components/machine-cabinet';
import { PrizeHatch, PRIZE_FLOOR_BOUNDS, type PrizeHatchTextures } from '../components/prize-hatch';
import { ResetButton } from '../components/reset-button';
import { ToySprite } from '../components/toy';
import { TransparentSideGlass } from '../components/transparent-side-glass';
import { CLAW_MACHINE_CONFIG, type ToyKind } from '../config';
import { projectClaw, projectSwayX, projectToy } from './clawProjection';
import type {
  ClawHudActionHandlers,
  ClawHudView,
  ClawHudViewState,
  ClawPrizeView,
  ClawSceneMotionView,
  ClawViewState,
  ToyViewState,
} from './clawSceneTypes';

// Габариты собранного автомата в локальных координатах.
const MACHINE_ART_WIDTH = 670;
const MACHINE_ART_HEIGHT = 1357;
const MACHINE_MARGIN = -25;
const MACHINE_SCALE = 0.85;
const MACHINE_VERTICAL_OFFSET = 0.015;
const MACHINE_TOP_Y = -715;
const SCENE_TOP_MARGIN = 20;
const PRIZE_SCREEN_BOTTOM_MARGIN = 4;
const CONNECTOR_CEILING_Y = -420;
const JOYSTICK_POSITION = { x: 180, y: 280 } as const;
const DROP_BUTTON_POSITION = { x: 0, y: 280 } as const;
const RESET_BUTTON_POSITION = { x: 180, y: -450 } as const;
const PRIZE_HATCH_POSITION = { x: 80, y: 485 } as const;
const GLASS_MONOLITH_POSITION = { x: 175, y: 135 } as const;

export class MainScene
  extends Container
  implements ClawSceneMotionView, ClawHudView, ClawPrizeView
{
  private readonly background: Sprite;
  private readonly cabinet: MachineCabinet;
  private readonly claw: Claw;
  private readonly joystick: Joystick;
  private readonly dropButton: DropButton;
  private readonly resetButton: ResetButton;
  private readonly prizeHatch: PrizeHatch;
  private readonly toyLayer = new Container();
  private readonly frontToyLayer = new Container();
  private readonly toySprites = new Map<string, ToySprite>();
  private readonly toyTextures: Readonly<Record<ToyKind, Texture>>;
  private clawSwayX = 0;

  constructor(
    backgroundTexture: Texture,
    machineTextures: MachineTextures,
    frontGlassTexture: Texture,
    sideGlassTexture: Texture,
    glassTextures: GlassTextures,
    clawTextures: ClawTextures,
    joystickTextures: JoystickTextures,
    dropButtonTextures: DropButtonTextures,
    prizeHatchTextures: PrizeHatchTextures,
    toyTextures: Readonly<Record<ToyKind, Texture>>,
  ) {
    super();
    this.background = new Sprite(backgroundTexture);
    this.background.anchor.set(0.5);
    this.cabinet = new MachineCabinet(machineTextures);
    this.toyTextures = toyTextures;
    this.toyLayer.sortableChildren = true;
    this.frontToyLayer.sortableChildren = true;

    const glassMonolith = new GlassMonolith(glassTextures);
    glassMonolith.position.set(GLASS_MONOLITH_POSITION.x, GLASS_MONOLITH_POSITION.y);
    glassMonolith.sideOverlay.position.set(GLASS_MONOLITH_POSITION.x, GLASS_MONOLITH_POSITION.y);
    const frontGlass = new FrontGlass(frontGlassTexture);
    const transparentSideGlass = new TransparentSideGlass(sideGlassTexture);

    this.claw = new Claw(clawTextures);
    this.joystick = new Joystick(joystickTextures);
    this.joystick.position.set(JOYSTICK_POSITION.x, JOYSTICK_POSITION.y);
    this.dropButton = new DropButton(dropButtonTextures);
    this.dropButton.position.set(DROP_BUTTON_POSITION.x, DROP_BUTTON_POSITION.y);
    this.resetButton = new ResetButton();
    this.resetButton.position.set(RESET_BUTTON_POSITION.x, RESET_BUTTON_POSITION.y);
    this.prizeHatch = new PrizeHatch(prizeHatchTextures, toyTextures);
    this.prizeHatch.position.set(PRIZE_HATCH_POSITION.x, PRIZE_HATCH_POSITION.y);

    const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;
    this.updateClaw({ ...clawHome, z: zRange.max, open: true });

    this.cabinet.interior.addChild(
      this.toyLayer,
      this.claw,
      glassMonolith,
      transparentSideGlass,
      frontGlass,
      this.frontToyLayer,
      glassMonolith.sideOverlay,
      this.prizeHatch,
      this.dropButton,
      this.joystick,
    );
    // Кнопка должна оставаться видимой поверх крыши корпуса.
    this.cabinet.addChild(this.resetButton);
    this.addChild(this.background, this.cabinet);
  }

  updateClaw(state: ClawViewState): void {
    const { x, y } = projectClaw(state);
    this.claw.position.set(x, y);
    this.clawSwayX = projectSwayX(state.swayX ?? 0);
    this.claw.setSway(this.clawSwayX);
    this.claw.connectToCeiling(CONNECTOR_CEILING_Y);
    this.claw.setOpen(state.open);
  }

  setHudActionHandlers(handlers: ClawHudActionHandlers): void {
    this.joystick.setDirectionHandler(handlers.onJoystickMove ?? null);
    this.dropButton.setPressHandler(handlers.onDrop ?? null);
    this.resetButton.setResetHandler(handlers.onReset ?? null);
  }

  reset(): void {
    this.prizeHatch.reset();
    this.dropButton.setEnabled(false);
    this.joystick.setEnabled(false);
  }

  updateHud(state: ClawHudViewState): void {
    this.joystick.setEnabled(state.directionsEnabled);
    this.dropButton.setEnabled(state.dropEnabled);
  }

  showPrize(kind: ToyKind): void {
    this.prizeHatch.showPrize(kind);
  }

  setPrizeProgress(progress: number): void {
    this.prizeHatch.setProgress(progress);
  }

  hidePrize(): void {
    this.prizeHatch.hidePrize();
  }

  updateToys(toys: readonly ToyViewState[]): void {
    const seen = new Set<string>();
    let hasCarriedToy = false;

    for (const state of toys) {
      seen.add(state.id);
      let sprite = this.toySprites.get(state.id);
      if (!sprite) {
        const texture = this.toyTextures[state.kind];
        sprite = new ToySprite(texture);
        this.toySprites.set(state.id, sprite);
        this.toyLayer.addChild(sprite);
      }

      const targetLayer = state.inFrontOfGlass ? this.frontToyLayer : this.toyLayer;
      if (sprite.parent !== targetLayer) targetLayer.addChild(sprite);

      sprite.visible = state.visible;
      if (!state.visible) continue;

      hasCarriedToy ||= state.carried;
      sprite.setHighlighted(state.highlighted);
      sprite.rotation = state.rotation;
      const { x, y } = projectToy(state);
      const carriedAnchorOffset = state.carried ? sprite.height / 2 : 0;
      sprite.position.set(
        x + (state.carried ? this.clawSwayX : 0) + state.offsetX,
        y + carriedAnchorOffset + state.offsetY,
      );
      sprite.zIndex = state.y;
    }
    for (const [id, sprite] of this.toySprites) {
      if (!seen.has(id)) sprite.visible = false;
    }

    this.claw.setCarrying(hasCarriedToy);
  }

  resize(width: number, height: number): void {
    const scale = Math.max(
      width / this.background.texture.width,
      height / this.background.texture.height,
    );
    this.background.scale.set(scale);
    this.background.position.set(width / 2, height / 2);

    const availableHeight = Math.max(1, height - SCENE_TOP_MARGIN - PRIZE_SCREEN_BOTTOM_MARGIN);
    const prizeBottomY = PRIZE_HATCH_POSITION.y + PRIZE_FLOOR_BOUNDS.bottom;
    const prizeRightX = PRIZE_HATCH_POSITION.x + PRIZE_FLOOR_BOUNDS.right;
    const machineScale = Math.min(
      Math.min(
        Math.max(1, width - MACHINE_MARGIN * 2) / MACHINE_ART_WIDTH,
        Math.max(1, height - MACHINE_MARGIN * 2) / MACHINE_ART_HEIGHT,
      ) * MACHINE_SCALE,
      availableHeight / (prizeBottomY - MACHINE_TOP_Y),
      Math.max(1, width / 2 - MACHINE_MARGIN) / prizeRightX,
    );
    const preferredY = height * (0.55 + MACHINE_VERTICAL_OFFSET);
    const highestY = SCENE_TOP_MARGIN - MACHINE_TOP_Y * machineScale;
    const lowestY = height - PRIZE_SCREEN_BOTTOM_MARGIN - prizeBottomY * machineScale;
    this.cabinet.scale.set(machineScale);
    this.cabinet.position.set(width / 2, Math.max(highestY, Math.min(preferredY, lowestY)));
  }
}
