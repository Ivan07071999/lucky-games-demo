import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config/gameConfig';

const AUTOMATIC_TRANSPORT_SLOWDOWN = 1.5;

describe('CLAW_MACHINE_CONFIG gameplay invariants', () => {
  const { gameplay } = CLAW_MACHINE_CONFIG;

  it('uses the documented play area and chute geometry', () => {
    expect(gameplay.playArea).toEqual({ x: 0, y: 0, width: 480, height: 360 });
    expect(gameplay.chute).toEqual({
      x: 480 - 480 / 5,
      y: 360 - 56,
      width: 480 / 5,
      height: 48,
    });
  });

  it('keeps claw travel inside margins and above the play floor', () => {
    expect(gameplay.clawTravelBounds).toEqual({
      x: 24,
      y: 24,
      width: 480 - 48,
      height: 360 - 24,
    });
    expect(gameplay.clawHome).toEqual({ x: 240, y: 240 });
  });

  it('stores probabilities within the unit interval', () => {
    expect(gameplay.grabSuccessChance).toBeGreaterThanOrEqual(0);
    expect(gameplay.grabSuccessChance).toBeLessThanOrEqual(1);
    expect(gameplay.transportSlipChance).toBeGreaterThanOrEqual(0);
    expect(gameplay.transportSlipChance).toBeLessThanOrEqual(1);
  });

  it('wires toy spawn metadata from the layout module', () => {
    expect(gameplay.toyFootprintRadius).toBe(22);
    expect(gameplay.toyGlassClearance).toBe(55);
    expect(gameplay.zRange).toEqual({ min: 0, max: 220 });
  });
});

describe('CLAW_MACHINE_CONFIG presentation invariants', () => {
  const { presentation } = CLAW_MACHINE_CONFIG;

  it('slows ascending, delivering, and returning phases uniformly', () => {
    const slowedMs = 900 * AUTOMATIC_TRANSPORT_SLOWDOWN;
    expect(presentation.phaseDurationsMs.ascending).toBe(800 * AUTOMATIC_TRANSPORT_SLOWDOWN);
    expect(presentation.phaseDurationsMs.delivering).toBe(slowedMs);
    expect(presentation.phaseDurationsMs.returning).toBe(slowedMs);
  });

  it('keeps transport slip progress window ordered', () => {
    expect(presentation.transportSlipProgress.min).toBeLessThan(
      presentation.transportSlipProgress.max,
    );
  });

  it('uses positive motion and animation timings', () => {
    expect(presentation.clawMoveSpeedUnitsPerSecond).toBeGreaterThan(0);
    expect(presentation.prizeDropDurationMs).toBeGreaterThan(0);
    expect(presentation.shortenedAnimationFactor).toBeGreaterThan(0);
    expect(presentation.shortenedAnimationFactor).toBeLessThan(1);
  });
});
