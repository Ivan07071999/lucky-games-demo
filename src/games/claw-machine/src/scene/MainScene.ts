import { Container, Sprite, type Texture } from 'pixi.js';
import { Claw, type ClawTextures } from '../components/claw';
import { GlassMonolith, type GlassTextures } from '../components/glass-monolith';
import { MachineCabinet, type MachineTextures } from '../components/machine-cabinet';
import { ToySprite } from '../components/toy';

// Габариты собранного автомата в локальных координатах.
const MACHINE_ART_WIDTH = 670;
const MACHINE_ART_HEIGHT = 1357;
const MACHINE_MARGIN = 16;
const MACHINE_SCALE = 0.85;
const MACHINE_VERTICAL_OFFSET = 0.08;
const CLAW_X = 0;
const CLAW_Y = -320;
const TOY_X = -50;
const TOY_Y = 150;

export class MainScene extends Container {
  private readonly background: Sprite;
  private readonly cabinet: MachineCabinet;

  constructor(
    backgroundTexture: Texture,
    machineTextures: MachineTextures,
    glassTextures: GlassTextures,
    clawTextures: ClawTextures,
    toyTexture: Texture,
  ) {
    super();
    this.background = new Sprite(backgroundTexture);
    this.background.anchor.set(0.5);
    this.cabinet = new MachineCabinet(machineTextures);

    const glassMonolith = new GlassMonolith(glassTextures);
    glassMonolith.position.set(195, 155);

    const claw = new Claw(clawTextures);
    claw.position.set(CLAW_X, CLAW_Y);

    const toy = new ToySprite(toyTexture);
    toy.position.set(TOY_X, TOY_Y);

    this.cabinet.interior.addChild(toy, claw, glassMonolith);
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
