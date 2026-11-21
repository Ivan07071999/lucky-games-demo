import type { ClawMachineGameplayConfig } from '../../config';
import type { ToyField } from '../ToyField';
import type { ToyBody, ToyMotion } from './toyPhysicsTypes';

export class ToyBodyStore {
  private readonly bodies = new Map<string, ToyBody>();

  constructor(field: ToyField, gameplay: ClawMachineGameplayConfig) {
    const layout = new Map(gameplay.initialToys.map((toy) => [toy.id, toy]));

    for (const toy of field.listToys()) {
      const spawn = layout.get(toy.id);
      const restAngle = spawn?.angle ?? 0;
      this.bodies.set(toy.id, {
        id: toy.id,
        x: toy.x,
        depth: toy.y,
        height: spawn?.initialHeight ?? gameplay.toyFootprintRadius,
        vx: 0,
        vh: 0,
        angle: restAngle,
        restAngle,
        canOverlapGlass: spawn?.behindGlass ?? false,
      });
    }
  }

  get(id: string): ToyBody | undefined {
    return this.bodies.get(id);
  }

  values(): ToyBody[] {
    return [...this.bodies.values()];
  }

  getMotion(id: string): ToyMotion | undefined {
    const body = this.bodies.get(id);
    return body ? { height: body.height, rotation: body.angle } : undefined;
  }
}
