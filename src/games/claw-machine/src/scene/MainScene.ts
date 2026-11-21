import { Container, Sprite } from 'pixi.js';
import { Claw } from '../components/claw';
import { FrontGlass } from '../components/front-glass';
import { GlassMonolith } from '../components/glass-monolith';
import { MachineCabinet } from '../components/machine-cabinet';
import { PrizeHatch } from '../components/prize-hatch';
import { TransparentSideGlass } from '../components/transparent-side-glass';
import { CLAW_MACHINE_CONFIG, type ToyKind } from '../config';
import { projectClaw, projectSwayX } from './clawProjection';
import type {
  ClawHudActionHandlers,
  ClawHudView,
  ClawHudViewState,
  ClawPrizeView,
  ClawSceneMotionView,
  ClawViewState,
  ToyViewState,
} from './clawSceneTypes';
import { MachineControlsView } from './MachineControlsView';
import { calculateMainSceneLayout, MAIN_SCENE_POSITIONS } from './mainSceneLayout';
import type { MainSceneTextures } from './MainSceneTextures';
import { ToyLayerView } from './ToyLayerView';

export class MainScene
  extends Container
  implements ClawSceneMotionView, ClawHudView, ClawPrizeView
{
  private readonly background: Sprite;
  private readonly cabinet: MachineCabinet;
  private readonly claw: Claw;
  private readonly controls: MachineControlsView;
  private readonly prizeHatch: PrizeHatch;
  private readonly toys: ToyLayerView;
  private clawSwayX = 0;

  constructor(textures: MainSceneTextures) {
    super();

    this.background = new Sprite(textures.background);
    this.background.anchor.set(0.5);
    this.cabinet = new MachineCabinet(textures.machine);
    this.claw = new Claw(textures.claw);
    this.controls = new MachineControlsView(textures.joystick, textures.dropButton);
    this.prizeHatch = new PrizeHatch(textures.prizeHatch, textures.toys);
    this.toys = new ToyLayerView(textures.toys);

    this.positionComponents();
    this.assembleMachine(textures);

    const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;
    this.updateClaw({ ...clawHome, z: zRange.max, open: true });
    this.addChild(this.background, this.cabinet);
  }

  updateClaw(state: ClawViewState): void {
    const { x, y } = projectClaw(state);
    this.claw.position.set(x, y);
    this.clawSwayX = projectSwayX(state.swayX ?? 0);
    this.claw.setSway(this.clawSwayX);
    this.claw.connectToCeiling(MAIN_SCENE_POSITIONS.connectorCeilingY);
    this.claw.setOpen(state.open);
  }

  updateToys(toys: readonly ToyViewState[]): void {
    this.claw.setCarrying(this.toys.update(toys, this.clawSwayX));
  }

  setHudActionHandlers(handlers: ClawHudActionHandlers): void {
    this.controls.setActionHandlers(handlers);
  }

  updateHud(state: ClawHudViewState): void {
    this.controls.update(state);
  }

  reset(): void {
    this.prizeHatch.reset();
    this.controls.reset();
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

  resize(width: number, height: number): void {
    const layout = calculateMainSceneLayout(
      width,
      height,
      this.background.texture.width,
      this.background.texture.height,
    );

    this.background.scale.set(layout.background.scale);
    this.background.position.set(layout.background.x, layout.background.y);
    this.cabinet.scale.set(layout.cabinet.scale);
    this.cabinet.position.set(layout.cabinet.x, layout.cabinet.y);
  }

  private positionComponents(): void {
    this.prizeHatch.position.set(
      MAIN_SCENE_POSITIONS.prizeHatch.x,
      MAIN_SCENE_POSITIONS.prizeHatch.y,
    );
  }

  private assembleMachine(textures: MainSceneTextures): void {
    const glassMonolith = new GlassMonolith(textures.glass);
    glassMonolith.position.set(
      MAIN_SCENE_POSITIONS.glassMonolith.x,
      MAIN_SCENE_POSITIONS.glassMonolith.y,
    );
    glassMonolith.sideOverlay.position.copyFrom(glassMonolith.position);

    this.cabinet.interior.addChild(
      this.toys.backLayer,
      this.claw,
      glassMonolith,
      new TransparentSideGlass(textures.sideGlass),
      new FrontGlass(textures.frontGlass),
      this.toys.frontLayer,
      glassMonolith.sideOverlay,
      this.prizeHatch,
      this.controls.interiorLayer,
    );

    this.cabinet.addChild(this.controls.overlayLayer);
  }
}
