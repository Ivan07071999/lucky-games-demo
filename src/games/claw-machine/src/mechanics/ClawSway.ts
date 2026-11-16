const STIFFNESS = 90;
const DAMPING = 6;
const MAX_OFFSET = 18;

export class ClawSway {
  private offset = 0;
  private velocity = 0;
  private lastPivotX: number;

  constructor(pivotX: number) {
    this.lastPivotX = pivotX;
  }

  update(pivotX: number, seconds: number): number {
    this.offset -= pivotX - this.lastPivotX;
    this.lastPivotX = pivotX;

    this.velocity += (-STIFFNESS * this.offset - DAMPING * this.velocity) * seconds;
    this.offset += this.velocity * seconds;

    if (Math.abs(this.offset) > MAX_OFFSET) {
      this.offset = Math.sign(this.offset) * MAX_OFFSET;
      this.velocity = 0;
    }

    return this.offset;
  }

  reset(pivotX: number): void {
    this.lastPivotX = pivotX;
    this.offset = 0;
    this.velocity = 0;
  }
}
