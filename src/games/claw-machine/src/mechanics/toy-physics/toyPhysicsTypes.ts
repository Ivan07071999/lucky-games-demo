export interface ToyBody {
  readonly id: string;
  x: number;
  depth: number;
  height: number;
  vx: number;
  vh: number;
  angle: number;
  readonly restAngle: number;
  readonly canOverlapGlass: boolean;
}

export interface ToyMotion {
  readonly height: number;
  readonly rotation: number;
}

export interface ToyPhysicsBounds {
  readonly radius: number;
  readonly leftEdge: number;
  readonly chuteEdge: number;
  readonly glassClearance: number;
  readonly rightEdge: number;
}

export type ConstraintOutcome = 'none' | 'settled' | 'delivered';
