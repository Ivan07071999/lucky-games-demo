import type { ClawMachineGame } from '../../games/claw-machine/src/application/ClawMachineGame';
import type { EgyptSlotFlow } from '../../games/egypt-slot/src/fsm/EgyptSlotFlow';

type ClawRuntime = Pick<ClawMachineGame, 'start' | 'stop'>;

type EgyptRuntime = Pick<EgyptSlotFlow, 'start' | 'stop'>;

export function createClawRuntimeMock(runtime: ClawRuntime) {
  return class {
    start = runtime.start;
    stop = runtime.stop;
  } as unknown as typeof ClawMachineGame;
}

export function createEgyptRuntimeMock(
  createRuntime: (onLoadingChange?: (loading: boolean) => void) => EgyptRuntime,
) {
  return class {
    start!: EgyptSlotFlow['start'];
    stop!: EgyptSlotFlow['stop'];

    constructor(
      _container: HTMLElement,
      _messages: unknown,
      onLoadingChange?: (loading: boolean) => void,
    ) {
      const runtime = createRuntime(onLoadingChange);
      this.start = runtime.start;
      this.stop = runtime.stop;
    }
  } as unknown as typeof EgyptSlotFlow;
}
