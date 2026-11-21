import { Container } from 'pixi.js';
import { DropButton, type DropButtonTextures } from '../components/drop-button';
import { Joystick, type JoystickTextures } from '../components/joystick';
import { ResetButton } from '../components/reset-button';
import type { ClawHudActionHandlers, ClawHudViewState } from './clawSceneTypes';
import { MAIN_SCENE_POSITIONS } from './mainSceneLayout';

export class MachineControlsView {
  readonly interiorLayer = new Container();
  readonly overlayLayer = new Container();

  private readonly joystick: Joystick;
  private readonly dropButton: DropButton;
  private readonly resetButton: ResetButton;

  constructor(joystickTextures: JoystickTextures, dropButtonTextures: DropButtonTextures) {
    this.joystick = new Joystick(joystickTextures);
    this.joystick.position.set(MAIN_SCENE_POSITIONS.joystick.x, MAIN_SCENE_POSITIONS.joystick.y);

    this.dropButton = new DropButton(dropButtonTextures);
    this.dropButton.position.set(
      MAIN_SCENE_POSITIONS.dropButton.x,
      MAIN_SCENE_POSITIONS.dropButton.y,
    );

    this.resetButton = new ResetButton();
    this.resetButton.position.set(
      MAIN_SCENE_POSITIONS.resetButton.x,
      MAIN_SCENE_POSITIONS.resetButton.y,
    );

    this.interiorLayer.addChild(this.dropButton, this.joystick);
    this.overlayLayer.addChild(this.resetButton);
  }

  setActionHandlers(handlers: ClawHudActionHandlers): void {
    this.joystick.setDirectionHandler(handlers.onJoystickMove ?? null);
    this.dropButton.setPressHandler(handlers.onDrop ?? null);
    this.resetButton.setResetHandler(handlers.onReset ?? null);
  }

  update(state: ClawHudViewState): void {
    this.joystick.setEnabled(state.directionsEnabled);
    this.dropButton.setEnabled(state.dropEnabled);
  }

  reset(): void {
    this.dropButton.setEnabled(false);
    this.joystick.setEnabled(false);
  }
}
