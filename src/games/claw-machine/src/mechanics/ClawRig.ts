import { CLAW_MACHINE_CONFIG, clamp, type ClawMachineGameplayConfig, type Vec2 } from '../config';

export interface ClawPosition {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface ClawRigSnapshot {
  readonly position: ClawPosition;
  readonly isOpen: boolean;
  readonly carriedToyId: string | null;
}

export class ClawRig {
  private position: ClawPosition;
  private isOpen = true;
  private carriedToyId: string | null = null;
  private readonly gameplay: ClawMachineGameplayConfig;

  constructor(
    gameplay: ClawMachineGameplayConfig = CLAW_MACHINE_CONFIG.gameplay,
    initial?: Partial<ClawPosition>,
  ) {
    this.gameplay = gameplay;
    const home = gameplay.clawHome;
    const xy = this.clampXY(initial?.x ?? home.x, initial?.y ?? home.y);
    this.position = {
      ...xy,
      z: this.clampZ(initial?.z ?? gameplay.zRange.max),
    };
  }

  snapshot(): ClawRigSnapshot {
    return {
      position: { ...this.position },
      isOpen: this.isOpen,
      carriedToyId: this.carriedToyId,
    };
  }

  get footprintCenter(): Vec2 {
    return { x: this.position.x, y: this.position.y };
  }

  isAtGrabDepth(grabDepthZ: number = this.gameplay.grabDepthZ): boolean {
    return this.position.z <= grabDepthZ;
  }

  open(): void {
    if (this.carriedToyId !== null) {
      throw new Error('Cannot open the claw while it is carrying a toy');
    }
    this.isOpen = true;
  }

  close(): void {
    this.isOpen = false;
  }

  moveBy(deltaX: number, deltaY: number): void {
    const xy = this.clampXY(this.position.x + deltaX, this.position.y + deltaY);
    this.position = { ...this.position, ...xy };
  }

  setPosition(x: number, y: number): void {
    const xy = this.clampXY(x, y);
    this.position = { ...this.position, ...xy };
  }

  setZ(z: number): void {
    this.position = { ...this.position, z: this.clampZ(z) };
  }

  attachToy(toyId: string): boolean {
    if (this.carriedToyId !== null) {
      return false;
    }
    this.carriedToyId = toyId;
    this.isOpen = false;
    return true;
  }

  detachCarriedToy(): string | null {
    const id = this.carriedToyId;
    this.carriedToyId = null;
    this.isOpen = true;
    return id;
  }

  private clampXY(x: number, y: number): { x: number; y: number } {
    const bounds = this.gameplay.clawTravelBounds;
    return {
      x: clamp(x, bounds.x, bounds.x + bounds.width),
      y: clamp(y, bounds.y, bounds.y + bounds.height),
    };
  }

  private clampZ(z: number): number {
    const { min, max } = this.gameplay.zRange;
    return clamp(z, min, max);
  }
}
