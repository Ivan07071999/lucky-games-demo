import type { Application } from 'pixi.js';
import { ClawController } from '../controllers/ClawController';
import { InputController } from '../controllers/InputController';
import { PrizeController } from '../controllers/PrizeController';
import { GameEmitter, type ClawGameEvents } from '../events';
import { ClawPhaseName, clawPhaseTransitions, PhaseManager } from '../fsm';
import { createClawPhases } from '../phases-flow/createClawPhases';
import type { ClawSceneView } from '../scene/clawSceneTypes';
import { GameStore } from '../stores/GameStore';

export class GameContext {
  private readonly store = new GameStore();
  private readonly events = new GameEmitter<ClawGameEvents>();
  private readonly claw: ClawController;
  private readonly prizeOutput: PrizeController;
  private readonly input: InputController;
  private readonly phases: PhaseManager<ClawPhaseName, typeof clawPhaseTransitions>;
  private readonly scene: ClawSceneView;

  constructor(application: Application, scene: ClawSceneView) {
    this.scene = scene;
    this.claw = new ClawController(application, scene, () => this.store.canMove);
    this.prizeOutput = new PrizeController(application, scene);
    this.input = new InputController({
      onDirectionChange: (direction) => this.claw.setDirection(direction),
      onDropRequested: () => {
        if (this.store.canDrop) this.events.emit('ui:dropRequested');
      },
    });
    scene.setHudActionHandlers({
      onDrop: () => this.input.requestDrop(),
      onDirectionPress: (direction) => this.input.pressDirection(direction),
      onDirectionRelease: (direction) => this.input.releaseDirection(direction),
    });

    this.phases = new PhaseManager(
      ClawPhaseName.booting,
      createClawPhases(this.claw, this.prizeOutput, this.store, this.events, this.updateHud),
      clawPhaseTransitions,
      () => {
        this.input.stop();
        this.claw.stop();
        this.events.destroy();
      },
      this.store,
    );
  }

  start(): void {
    this.claw.start();
    this.input.start();
    void this.phases.start().catch((error: unknown) => {
      console.error('Claw machine flow failed', error);
    });
  }

  stop(): void {
    this.phases.stop();
  }

  private readonly updateHud = (): void => {
    const result = this.store.lastRoundResult;
    const resultText = result
      ? result.outcome === 'success'
        ? 'Игрушка поймана!'
        : 'Промах'
      : 'Готово к игре';
    this.scene.updateHud({
      score: this.store.deliveredCount,
      resultText,
      dropEnabled: this.store.canDrop,
      directionsEnabled: this.store.canMove,
      activeDirection: null,
    });
  };
}
