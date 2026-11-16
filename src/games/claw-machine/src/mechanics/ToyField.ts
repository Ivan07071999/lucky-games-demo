import { CLAW_MACHINE_CONFIG, type ClawMachineGameplayConfig, type ToyKind } from '../config';

export type ToyState = 'onField' | 'grabbed' | 'falling' | 'delivered';

/** Публичный снимок игрушки; мутации снаружи не влияют на поле. */
export interface Toy {
  readonly id: string;
  readonly kind: ToyKind;
  readonly x: number;
  readonly y: number;
  readonly state: ToyState;
}

interface MutableToy {
  id: string;
  kind: ToyKind;
  x: number;
  y: number;
  state: ToyState;
}

export interface DeliverResult {
  readonly toyId: string;
  /** true, если приз учтён в этот раз; false, если уже был выдан ранее. */
  readonly newlyDelivered: boolean;
}

function snapshotToy(toy: MutableToy): Toy {
  return {
    id: toy.id,
    kind: toy.kind,
    x: toy.x,
    y: toy.y,
    state: toy.state,
  };
}

export class ToyField {
  private readonly toys = new Map<string, MutableToy>();
  private readonly deliveredOrder: string[] = [];

  constructor(
    gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay,
    toys?: Iterable<Toy>,
  ) {
    const seed =
      toys ??
      gameplay.initialToys.map((spawn) => ({
        id: spawn.id,
        kind: spawn.kind,
        x: spawn.x,
        y: spawn.y,
        state: 'onField' as const,
      }));
    for (const toy of seed) {
      this.toys.set(toy.id, { ...toy });
    }
  }

  listToys(): readonly Toy[] {
    return [...this.toys.values()].map(snapshotToy);
  }

  getToy(id: string): Toy | undefined {
    const toy = this.toys.get(id);
    return toy ? snapshotToy(toy) : undefined;
  }

  toysAvailableForPickup(): readonly Toy[] {
    return [...this.toys.values()].filter((t) => t.state === 'onField').map(snapshotToy);
  }

  markGrabbed(toyId: string): boolean {
    const toy = this.toys.get(toyId);
    if (!toy || toy.state !== 'onField') {
      return false;
    }
    toy.state = 'grabbed';
    return true;
  }

  beginFall(toyId: string): boolean {
    const toy = this.toys.get(toyId);
    if (!toy || toy.state !== 'grabbed') return false;
    toy.state = 'falling';
    return true;
  }

  settle(toyId: string): void {
    const toy = this.toys.get(toyId);
    if (toy?.state === 'falling') toy.state = 'onField';
  }

  moveToy(toyId: string, x: number, y: number): void {
    const toy = this.toys.get(toyId);
    if (!toy || toy.state === 'delivered') return;
    toy.x = x;
    toy.y = y;
  }

  deliver(toyId: string): DeliverResult {
    const toy = this.toys.get(toyId);
    if (!toy) {
      return { toyId, newlyDelivered: false };
    }
    if (toy.state === 'delivered') {
      return { toyId, newlyDelivered: false };
    }
    if (toy.state !== 'grabbed' && toy.state !== 'falling') {
      return { toyId, newlyDelivered: false };
    }
    toy.state = 'delivered';
    if (!this.deliveredOrder.includes(toyId)) {
      this.deliveredOrder.push(toyId);
    }
    return { toyId, newlyDelivered: true };
  }

  releaseGrabbed(toyId: string): void {
    const toy = this.toys.get(toyId);
    if (!toy || toy.state !== 'grabbed') {
      return;
    }
    toy.state = 'onField';
  }

  deliveredToyIds(): readonly string[] {
    return [...this.deliveredOrder];
  }

  deliveredCount(): number {
    return this.deliveredOrder.length;
  }
}
