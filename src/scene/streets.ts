import { section, mainRoad } from '../rules/lanes.ts';
// Axis-aligned street centre lines in metres, shared by rendering, bounds and navigation.
export const streets: [number, number, number, number][] = [
  [0, 20, 0, -177],
  [-56, -188, -11, -188],
  [11, -188, 56, -188],
  [-56, -188, -56, -136],
  [56, -188, 56, -136],
  [-56, -80, 56, -80],
  [-56, -136, 56, -136],
  [-56, -80, -56, -136],
  [56, -80, 56, -136],
  [0, -108, 56, -108],
];

export function onStreet(x: number, z: number) {
  if (z >= -114 && z <= -97 && x >= -53 && x <= -49.75) return true;
  if (x >= 60 && x <= 83 && z >= -179 && z <= -141) return true;
  if (z >= mainRoad.ends[0] && z <= mainRoad.ends[1]) {
    const { west, east } = section(z);
    if (x >= west - 1 && x <= east + 1) return true;
  }
  const radius = Math.hypot(x, z + 188);
  if (radius < 8.5) return false;
  if (radius <= 15.5) return true;
  return (
    z >= -215 &&
    z <= 15 &&
    streets.some(([a, b, c, d]) => {
      const dx = Math.max(Math.min(a, c) - x, 0, x - Math.max(a, c));
      const dz = Math.max(Math.min(b, d) - z, 0, z - Math.max(b, d));
      return dx * dx + dz * dz <= 4.5 ** 2;
    })
  );
}
