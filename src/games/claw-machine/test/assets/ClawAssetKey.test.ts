import { describe, expect, it } from 'vitest';

import { ClawAssetKey } from '../../src/assets/ClawAssetKey';
import { ClawImageAssets } from '../../src/assets/ClawImageAssets';

describe('ClawAssetKey', () => {
  it('uses stable claw.* aliases for every logical asset id', () => {
    const values = Object.values(ClawAssetKey);

    expect(values).toHaveLength(27);
    for (const alias of values) {
      expect(alias).toMatch(/^claw\./);
    }
    expect(new Set(values).size).toBe(values.length);
  });

  it('matches the manifest keys registered in ClawImageAssets', () => {
    const manifestKeys = Object.keys(ClawImageAssets).sort();
    const assetKeys = Object.values(ClawAssetKey).sort();

    expect(manifestKeys).toEqual(assetKeys);
  });
});
