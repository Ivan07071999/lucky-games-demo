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
const MACHINE_WIDTH = 200;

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
  objectScale: number;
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
  const machineScale = MACHINE_WIDTH / (playWidth + 40);
  const machineX = 48;
  const machineY = 56;
  const playAreaX = machineX + 20 * machineScale;
  const playAreaY = machineY + 52 * machineScale;
  const scaledPlayWidth = playWidth * machineScale;
  const chuteSize = scaledPlayWidth / 5;

  return {
    designWidth: 400,
    designHeight: 600,
    logicDomain: { ...logicDomain },
    machine: {
      x: machineX,
      y: machineY,
      width: MACHINE_WIDTH,
      height: 388 * machineScale,
    },
    playArea: {
      x: playAreaX,
      y: playAreaY,
      width: scaledPlayWidth,
      height: playHeight * machineScale,
    },
    railY: machineY + 40 * machineScale,
    objectScale: machineScale,
    chute: {
      x: playAreaX,
      y: machineY + 296 * machineScale,
      width: chuteSize,
      height: chuteSize,
    },
    clawHomeZ: CLAW_Z_HOME,
    clawMaxZ: CLAW_Z_HOME,
    hudBandHeight: 132,
    minViewportPadding: 12,
  };
}

export const CLAW_SCENE_GEOMETRY = createClawSceneGeometry();
