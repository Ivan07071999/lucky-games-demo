import { makeAutoObservable } from 'mobx';
import { ClawPhaseName, CLAW_PLAY_CYCLE_PHASES, type PhaseSink } from '../fsm';
import type { ClawPrize, DropRoundResult } from './prizeTypes';

export class GameStore implements PhaseSink<ClawPhaseName> {
  phase: ClawPhaseName | null = ClawPhaseName.booting;
  dropCycleActive = false;
  carriedPrize: ClawPrize | null = null;
  lastRoundResult: DropRoundResult | null = null;
  private readonly deliveredPrizeLedger: ClawPrize[] = [];
  private readonly deliveredPrizeIds = new Set<string>();

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get canMove(): boolean {
    return this.phase === ClawPhaseName.idle && !this.dropCycleActive;
  }

  get deliveredPrizes(): readonly ClawPrize[] {
    return this.deliveredPrizeLedger.slice();
  }

  get canDrop(): boolean {
    return this.phase === ClawPhaseName.idle && !this.dropCycleActive;
  }

  get deliveredCount(): number {
    return this.deliveredPrizeLedger.length;
  }

  get isInPlayCycle(): boolean {
    return (
      this.phase !== null &&
      (CLAW_PLAY_CYCLE_PHASES as readonly ClawPhaseName[]).includes(this.phase)
    );
  }

  setPhase(phase: ClawPhaseName | null): void {
    this.phase = phase;
    if (phase === ClawPhaseName.idle) {
      this.dropCycleActive = false;
    }
  }

  tryBeginDropCycle(): boolean {
    if (!this.canDrop) return false;
    this.dropCycleActive = true;
    this.lastRoundResult = null;
    return true;
  }

  setCarriedPrize(prize: ClawPrize | null): void {
    this.carriedPrize = prize;
  }

  setLastRoundResult(result: DropRoundResult): void {
    this.lastRoundResult = result;
  }

  /**
   * Учитывает выдачу приза ровно один раз по id. Возвращает false, если приз уже был выдан.
   */
  commitPrizeDelivery(prize: ClawPrize): boolean {
    if (this.deliveredPrizeIds.has(prize.id)) return false;

    this.deliveredPrizeIds.add(prize.id);
    this.deliveredPrizeLedger.push(prize);
    if (this.carriedPrize?.id === prize.id) {
      this.carriedPrize = null;
    }
    return true;
  }

  resetSession(): void {
    this.phase = ClawPhaseName.booting;
    this.dropCycleActive = false;
    this.carriedPrize = null;
    this.lastRoundResult = null;
    this.deliveredPrizeLedger.length = 0;
    this.deliveredPrizeIds.clear();
  }
}
