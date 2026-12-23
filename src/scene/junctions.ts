import { mainRoad, roadside, section } from '../rules/lanes.ts';
export const captions = {
  stop: ['206', 'STOP', 'Stop and give way'],
  yield: ['205', 'Vorfahrt gewähren', 'Give way'],
  priority: ['306', 'Vorfahrtstraße', 'Priority road'],
};
export type Kind = keyof typeof captions;
type Heading = 0 | 90 | 180 | -90;
export type Approach = { kind: Kind; z: number; heading: Heading };

// Heading is clockwise from north. All signed intersections lie on x = 0.
export const approaches: Approach[] = [];
for (const { z } of mainRoad.junctions) {
  approaches.push(
    { z, heading: 0, kind: 'priority' },
    { z, heading: 180, kind: 'priority' },
    { z, heading: -90, kind: z === -136 ? 'yield' : 'stop' },
  );
  if (z !== -108) approaches.push({ z, heading: 90, kind: z === -80 ? 'yield' : 'stop' });
}

export function signPose({ z, heading, kind }: Approach) {
  const yaw = (-heading * Math.PI) / 180;
  if (kind === 'priority') {
    const side = heading === 0 ? 1 : -1;
    const at = z + side * 8;
    return { yaw, x: roadside(at, side), z: at };
  }
  const side = heading === -90 ? 1 : -1;
  return {
    yaw,
    x: roadside(z, side, 1.3),
    z: z - side * (mainRoad.sideWidth / 2 + 0.75),
  };
}

export function upcoming(x: number, z: number, angle: number) {
  return approaches.find((a) => {
    const { yaw } = signPose(a);
    const distance = x * Math.sin(yaw) + (z - a.z) * Math.cos(yaw);
    const across = x * Math.cos(yaw) - (z - a.z) * Math.sin(yaw);
    const width = section(z);
    const setback =
      a.kind === 'priority'
        ? 0
        : a.heading === -90
          ? section(a.z).east
          : -section(a.z).west;
    return (
      Math.cos((angle * Math.PI) / 180 + yaw) > 0.86 &&
      (a.kind === 'priority'
        ? x >= width.west && x <= width.east
        : Math.abs(across) <= mainRoad.sideWidth / 2) &&
      distance >= (setback || 4) &&
      distance <= 22 + setback
    );
  });
}
