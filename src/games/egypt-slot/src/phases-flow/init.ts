import type { ApplicationController } from '../controllers/application-controller/ApplicationController';
import type { Phase } from '../fsm/PhaseManager';
import { PhaseName, type NextPhase } from '../fsm/transitions';

export class InitPhase implements Phase<typeof PhaseName.init, NextPhase<typeof PhaseName.init>> {
  readonly name = PhaseName.init;

  private readonly application: ApplicationController;
  private readonly container: HTMLElement;

  constructor(application: ApplicationController, container: HTMLElement) {
    this.application = application;
    this.container = container;
  }

  async enter(signal: AbortSignal): Promise<typeof PhaseName.loading> {
    signal.throwIfAborted();
    const application = await this.application.init(this.container);
    signal.throwIfAborted();

    if (!application) throw new Error('PixiJS application was not initialized');
    return PhaseName.loading;
  }
}
