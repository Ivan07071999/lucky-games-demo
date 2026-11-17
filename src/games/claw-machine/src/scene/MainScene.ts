import { Container, Sprite, type Texture } from 'pixi.js';
import { Claw, type ClawTextures } from '../components/claw';
import { GlassMonolith, type GlassTextures } from '../components/glass-monolith';
import { MachineCabinet, type MachineTextures } from '../components/machine-cabinet';
import { ToySprite } from '../components/toy';
import { CLAW_MACHINE_CONFIG, type ToyKind } from '../config';
import { ToyFloorOutline } from './ToyFloorOutline';
import { projectClaw, projectSwayX, projectToy } from './clawProjection';
import type { ClawSceneMotionView, ClawViewState, ToyViewState } from './clawSceneTypes';

// Габариты собранного автомата в локальных координатах.
const MACHINE_ART_WIDTH = 670;
const MACHINE_ART_HEIGHT = 1357;
const MACHINE_MARGIN = 16;
const MACHINE_SCALE = 0.85;
const MACHINE_VERTICAL_OFFSET = 0.08;
const CONNECTOR_CEILING_Y = -420;

export class MainScene extends Container implements ClawSceneMotionView {
  private readonly background: Sprite;
  private readonly cabinet: MachineCabinet;
  private readonly claw: Claw;
  private readonly toyLayer = new Container();
  private readonly frontToyLayer = new Container();
  private readonly toySprites = new Map<string, ToySprite>();
  private readonly toyTextures: Readonly<Record<ToyKind, Texture>>;
  private clawSwayX = 0;

  constructor(
    backgroundTexture: Texture,
    machineTextures: MachineTextures,
    glassTextures: GlassTextures,
    clawTextures: ClawTextures,
    toyTextures: Readonly<Record<ToyKind, Texture>>,
  ) {
    super();
    this.background = new Sprite(backgroundTexture);
    this.background.anchor.set(0.5);
    this.cabinet = new MachineCabinet(machineTextures);
    this.toyTextures = toyTextures;
    this.toyLayer.sortableChildren = true;
    this.frontToyLayer.sortableChildren = true;
    const toyFloorOutline = new ToyFloorOutline();
    toyFloorOutline.position.set(-35, -20);
    toyFloorOutline.zIndex = 1_000;
    this.toyLayer.addChild(toyFloorOutline);

    const glassMonolith = new GlassMonolith(glassTextures);
    glassMonolith.position.set(175, 135);

    this.claw = new Claw(clawTextures);

    const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;
    this.updateClaw({ ...clawHome, z: zRange.max, open: true });

    this.cabinet.interior.addChild(this.toyLayer, this.claw, glassMonolith, this.frontToyLayer);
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

    const machineScale =
      Math.min(
        Math.max(1, width - MACHINE_MARGIN * 2) / MACHINE_ART_WIDTH,
        Math.max(1, height - MACHINE_MARGIN * 2) / MACHINE_ART_HEIGHT,
      ) * MACHINE_SCALE;
    this.cabinet.scale.set(machineScale);
    this.cabinet.position.set(width / 2, height * (0.5 + MACHINE_VERTICAL_OFFSET));
  }
}
