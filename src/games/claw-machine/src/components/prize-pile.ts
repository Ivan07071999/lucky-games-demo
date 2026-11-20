export type PrizeLanding = {
  x: number;
  y: number;
  rotation: number;
};

type SettledPrize = { x: number; y: number };

export const PRIZE_PILE_LAYOUT = {
  floorY: 280,
  maxX: 260,
  toySeparation: 76,
  maxPileRise: 48,
  floorVariation: 12,
} as const;

const LANDING_OPTIONS = {
  attempts: 12,
  nearbyChance: 0.3,
  nearbyMinDistance: 28,
  nearbyMaxDistance: 76,
} as const;

export const PRIZE_FLOOR_Y = PRIZE_PILE_LAYOUT.floorY;
export const PRIZE_MAX_X = PRIZE_PILE_LAYOUT.maxX;

function getRestingY(x: number, floorY: number, prizes: readonly SettledPrize[]): number {
  let y = floorY;

  for (const prize of prizes) {
    const distanceX = Math.abs(x - prize.x);
    if (distanceX >= PRIZE_PILE_LAYOUT.toySeparation) continue;

    const verticalOffset = Math.sqrt(PRIZE_PILE_LAYOUT.toySeparation ** 2 - distanceX ** 2);
    y = Math.min(y, prize.y - verticalOffset);
  }

  return y;
}

function chooseHorizontalPosition(prizes: readonly SettledPrize[], random: () => number): number {
  const direction = random() < 0.5 ? -1 : 1;
  const nearby =
    prizes.length > 0 && random() < LANDING_OPTIONS.nearbyChance
      ? prizes[Math.floor(random() * prizes.length)]
      : null;
  const minDistance = LANDING_OPTIONS.nearbyMinDistance;
  const maxDistance = nearby ? LANDING_OPTIONS.nearbyMaxDistance : PRIZE_PILE_LAYOUT.maxX;
  const distance = minDistance + random() * (maxDistance - minDistance);
  const x = (nearby?.x ?? 0) + direction * distance;

  return Math.max(-PRIZE_PILE_LAYOUT.maxX, Math.min(PRIZE_PILE_LAYOUT.maxX, x));
}

function createLandingCandidate(
  prizes: readonly SettledPrize[],
  random: () => number,
): PrizeLanding {
  const x = chooseHorizontalPosition(prizes, random);
  const floorJitter = (random() - 0.5) * PRIZE_PILE_LAYOUT.floorVariation;
  const floorY = PRIZE_PILE_LAYOUT.floorY + floorJitter;
  const pileY = getRestingY(x, floorY, prizes);
  const highestAllowedY = PRIZE_PILE_LAYOUT.floorY - PRIZE_PILE_LAYOUT.maxPileRise;

  return {
    x,
    y: Math.max(highestAllowedY, pileY),
    rotation: (random() - 0.5) * 0.7,
  };
}

export function choosePrizeLanding(
  prizes: readonly SettledPrize[],
  random: () => number = Math.random,
): PrizeLanding {
  let lowestCandidate = createLandingCandidate(prizes, random);

  for (let attempt = 1; attempt < LANDING_OPTIONS.attempts; attempt += 1) {
    const candidate = createLandingCandidate(prizes, random);
    if (candidate.y > lowestCandidate.y) lowestCandidate = candidate;
  }

  return lowestCandidate;
}
