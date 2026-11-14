import { Container } from 'pixi.js';
import { ClawHud } from '../components/hud/ClawHud';
import { ClawVisual } from '../components/claw/ClawVisual';
import { MachineCabinet } from '../components/machine/MachineCabinet';
import { PrizeOutput } from '../components/machine/PrizeOutput';
import { RoomBackground } from '../components/room/RoomBackground';
import { ToysLayer } from '../components/toys/ToysLayer';
import {
  createClawSceneGeometry,
  DEFAULT_LOGIC_DOMAIN,
  type LogicDomainSize,
} from './clawSceneGeometry';
import {
  DEFAULT_TOY_SAMPLES,
  type ClawHudActionHandlers,
  type ClawHudViewState,
  type ClawViewState,
  type ToyViewState,
} from './clawSceneTypes';
import { computeClawSceneLayout, type ClawSceneLayout } from './gameLayout';

const DEFAULT_VIEWPORT = { width: 390, height: 844 };

export type MainSceneOptions = {
  logicDomain?: LogicDomainSize;
};

export class MainScene extends Container {
  private readonly geometry;
  private readonly world = new Container();
  private readonly room = new RoomBackground();
  private readonly machineBack = new MachineCabinet('back');
  private readonly toys = new ToysLayer();
  private readonly claw = new ClawVisual();
  private readonly machineFront = new MachineCabinet('front');
  private readonly prizeOutput = new PrizeOutput();
  private readonly hud = new ClawHud();

  private layout: ClawSceneLayout | null = null;
  private destroyedScene = false;

  constructor(options?: MainSceneOptions) {
    super();
    this.eventMode = 'passive';
    this.geometry = createClawSceneGeometry(options?.logicDomain ?? DEFAULT_LOGIC_DOMAIN);

    this.world.addChild(
      this.machineBack,
      this.toys,
      this.claw,
      this.machineFront,
      this.prizeOutput,
    );
    this.addChild(this.room, this.world, this.hud);

    this.resize(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
    this.updateClaw({ x: 240, y: 240, z: 220, open: true });
    this.updateToys(DEFAULT_TOY_SAMPLES);
    this.updateHud({
      score: 0,
      resultText: 'Готово к игре',
      dropEnabled: true,
      directionsEnabled: true,
      activeDirection: null,
    });
  }

  resize(viewportWidth: number, viewportHeight: number): void {
    if (this.destroyedScene) return;

    this.position.set(viewportWidth / 2, viewportHeight / 2);
    this.pivot.set(viewportWidth / 2, viewportHeight / 2);

    this.layout = computeClawSceneLayout({
      viewportWidth,
      viewportHeight,
      geometry: this.geometry,
    });
    const layout = this.layout;

    this.room.applyLayout(layout);

    this.world.position.copyFrom(layout.rootOffset);
    this.world.scale.set(layout.scale);

    this.machineBack.redraw(layout);
    this.machineFront.redraw(layout);
    this.prizeOutput.setLayout(layout);
    this.toys.setLayout(layout);
    this.claw.setLayout(layout);
    this.hud.applyLayout(layout);
  }

  setHudActionHandlers(handlers: ClawHudActionHandlers): void {
    this.hud.setActionHandlers(handlers);
  }

  showPrize(kind: ToyViewState['kind']): void {
    this.prizeOutput.show(kind);
  }

  setPrizeProgress(progress: number): void {
    this.prizeOutput.setProgress(progress);
  }

  hidePrize(): void {
    this.prizeOutput.hide();
  }

  updateClaw(state: ClawViewState): void {
    if (this.destroyedScene) return;
    this.claw.updateView(state);
  }

  updateToys(toys: readonly ToyViewState[]): void {
    if (this.destroyedScene) return;
    this.toys.updateToys(toys);
  }

  updateHud(state: ClawHudViewState): void {
    if (this.destroyedScene) return;
    this.hud.updateHud(state);
  }

  getLayout(): ClawSceneLayout | null {
    return this.layout;
  }

  override destroy(options?: Parameters<Container['destroy']>[0]): void {
    if (this.destroyedScene) return;
    this.destroyedScene = true;
    super.destroy(options ?? { children: true });
  }
}

export type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawViewState,
  ToyViewState,
} from './clawSceneTypes';
export type { ClawSceneLayout } from './gameLayout';
export type { LogicDomainSize } from './clawSceneGeometry';
