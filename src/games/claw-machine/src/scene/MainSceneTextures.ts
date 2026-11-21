import type { Texture } from 'pixi.js';
import type { ClawTextures } from '../components/claw';
import type { DropButtonTextures } from '../components/drop-button';
import type { GlassTextures } from '../components/glass-monolith';
import type { JoystickTextures } from '../components/joystick';
import type { MachineTextures } from '../components/machine-cabinet';
import type { PrizeHatchTextures } from '../components/prize-hatch';
import type { ToyKind } from '../config';

export interface MainSceneTextures {
  readonly background: Texture;
  readonly machine: MachineTextures;
  readonly frontGlass: Texture;
  readonly sideGlass: Texture;
  readonly glass: GlassTextures;
  readonly claw: ClawTextures;
  readonly joystick: JoystickTextures;
  readonly dropButton: DropButtonTextures;
  readonly prizeHatch: PrizeHatchTextures;
  readonly toys: Readonly<Record<ToyKind, Texture>>;
}
