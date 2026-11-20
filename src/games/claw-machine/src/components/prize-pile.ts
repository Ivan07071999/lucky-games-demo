export type PrizeLanding = {
  x: number;
  y: number;
  rotation: number;
};

type SettledPrize = { x: number; y: number };

// Локальная высота пола выдачи. Меньшее значение оставляет экранную точку
// игрушки на месте и даёт корпусу автомата опуститься ближе к полу.
export const PRIZE_FLOOR_Y = 280;
export const PRIZE_MAX_X = 260;
const TOY_SEPARATION = 76;
const MAX_PILE_RISE = 48;
const MIN_PILE_Y = PRIZE_FLOOR_Y - MAX_PILE_RISE;
const LANDING_ATTEMPTS = 12;

function restingHeight(x: number, floorY: number, prizes: readonly SettledPrize[]): number {
  let y = floorY;

  for (const prize of prizes) {
    const distanceX = Math.abs(x - prize.x);
    if (distanceX >= TOY_SEPARATION) continue;

    const height = Math.sqrt(TOY_SEPARATION ** 2 - distanceX ** 2);
    y = Math.min(y, prize.y - height);
  }

  return y;
}

function randomLanding(prizes: readonly SettledPrize[], random: () => number): PrizeLanding {
  const direction = random() < 0.5 ? -1 : 1;
  const nearby =
    prizes.length > 0 && random() < 0.3 ? prizes[Math.floor(random() * prizes.length)] : null;
  const distance = 28 + random() * (nearby ? 48 : PRIZE_MAX_X - 28);
  const x = Math.max(-PRIZE_MAX_X, Math.min(PRIZE_MAX_X, (nearby?.x ?? 0) + direction * distance));
  const floorY = PRIZE_FLOOR_Y + (random() - 0.5) * 12;

  return {
    x,
    y: Math.max(MIN_PILE_Y, restingHeight(x, floorY, prizes)),
    rotation: (random() - 0.5) * 0.7,
  };
}

export function choosePrizeLanding(
  prizes: readonly SettledPrize[],
  random: () => number = Math.random,
): PrizeLanding {
  let best = randomLanding(prizes, random);

  for (let attempt = 1; attempt < LANDING_ATTEMPTS; attempt += 1) {
    const landing = randomLanding(prizes, random);
    if (landing.y > best.y) best = landing;
  }

  return best;
}
