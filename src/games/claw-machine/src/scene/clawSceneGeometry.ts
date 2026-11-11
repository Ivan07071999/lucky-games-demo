export type LogicDomainSize = {
  width: number;
  height: number;
};

export const DEFAULT_LOGIC_DOMAIN: LogicDomainSize = {
  width: 480,
  height: 360,
};

export const CLAW_Z_HOME = 220;
export const CLAW_Z_GRAB = 0;

export type ClawSceneGeometry = {
  designWidth: number;
  designHeight: number;
  logicDomain: LogicDomainSize;
  machine: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  playArea: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  railY: number;
  chute: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  clawHomeZ: number;
  clawMaxZ: number;
  hudBandHeight: number;
  minViewportPadding: number;
};

export function createClawSceneGeometry(
  logicDomain: LogicDomainSize = DEFAULT_LOGIC_DOMAIN,
): ClawSceneGeometry {
  const aspect = logicDomain.width / logicDomain.height;
  const playHeight = 268;
  const playWidth = Math.round(playHeight * aspect);

  return {
    designWidth: 400,
    designHeight: 600,
    logicDomain: { ...logicDomain },
    machine: {
      x: 48,
      y: 56,
      width: playWidth + 40,
      height: 388,
    },
    playArea: {
      x: 68,
      y: 108,
      width: playWidth,
      height: playHeight,
    },
    railY: 96,
    chute: {
      x: 68 + Math.floor((playWidth - 152) / 2),
      y: 352,
      width: 152,
      height: 56,
    },
    clawHomeZ: CLAW_Z_HOME,
    clawMaxZ: CLAW_Z_HOME,
    hudBandHeight: 132,
    minViewportPadding: 12,
  };
}

export const CLAW_SCENE_GEOMETRY = createClawSceneGeometry();
