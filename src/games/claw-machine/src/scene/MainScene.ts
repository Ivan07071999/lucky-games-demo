import { Container, Sprite, type Texture } from 'pixi.js';
import { Claw, type ClawTextures } from '../components/claw';

// Размер видимой части claw_machine.png без прозрачных полей.
const MACHINE_ART_WIDTH = 737;
const MACHINE_ART_HEIGHT = 1356;
const MACHINE_MARGIN = 16;
const MACHINE_SCALE = 0.85;
const MACHINE_VERTICAL_OFFSET = 0.08;
const GLASS_CHAMBER_SCALE = 0.2;
const GLASS_CHAMBER_X = 205;
const GLASS_CHAMBER_Y = 55;
const GLASS_CHAMBER_ANGLE = -2;
const CLAW_X = 0;
const CLAW_Y = -290;

export class MainScene extends Container {
  private readonly background: Sprite;
  private readonly cabinet = new Container();

  constructor(
    backgroundTexture: Texture,
    machineTexture: Texture,
    glassChamberTexture: Texture,
    clawTextures: ClawTextures,
  ) {
    super();
    this.background = new Sprite(backgroundTexture);
    this.background.anchor.set(0.5);

    const machine = new Sprite(machineTexture);
    machine.anchor.set(0.5);

    const glassChamber = new Sprite(glassChamberTexture);
    glassChamber.anchor.set(0.5);
    glassChamber.scale.set(GLASS_CHAMBER_SCALE);
    glassChamber.position.set(GLASS_CHAMBER_X, GLASS_CHAMBER_Y);
    glassChamber.angle = GLASS_CHAMBER_ANGLE;

    const claw = new Claw(clawTextures);
    claw.position.set(CLAW_X, CLAW_Y);

    this.cabinet.addChild(machine, claw, glassChamber);
    this.addChild(this.background, this.cabinet);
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
