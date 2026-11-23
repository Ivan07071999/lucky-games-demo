import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig } from '../../../src/config';
import { ToyField, type Toy } from '../../../src/mechanics/ToyField';
import type { ToyBody, ToyPhysicsBounds } from '../../../src/mechanics/toy-physics/toyPhysicsTypes';

export const defaultGameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay;

export function seedToy(id: string, x = 100, y = 100, state: Toy['state'] = 'onField'): Toy {
  return { id, kind: 'ghost', x, y, state };
}

export function makeField(toys: Toy[]): ToyField {
  return new ToyField(defaultGameplay, toys);
}

export function defaultBounds(
  gameplay: ClawMachineGameplayConfig = defaultGameplay,
): ToyPhysicsBounds {
  return {
    radius: gameplay.toyFootprintRadius,
    leftEdge: gameplay.toyFloorLeftX,
    chuteEdge: gameplay.chute.x,
    glassClearance: gameplay.toyGlassClearance,
    rightEdge: gameplay.playArea.x + gameplay.playArea.width,
  };
}

export function makeBody(overrides: Partial<ToyBody> & Pick<ToyBody, 'id'>): ToyBody {
  return {
    x: 100,
    depth: 100,
    height: defaultGameplay.toyFootprintRadius,
    vx: 0,
    vh: 0,
    angle: 0,
    restAngle: 0,
    canOverlapGlass: false,
    ...overrides,
  };
}

export function gameplayWithSpawns(
  initialToys: ClawMachineGameplayConfig['initialToys'],
): ClawMachineGameplayConfig {
  return { ...defaultGameplay, initialToys };
}
