import { project } from './motorway.ts';
import motor from '../maps/data/motorway.json' with { type: 'json' };
import zone from '../maps/data/residential.json' with { type: 'json' };
import type { RoadNetwork } from '../maps/junctionSchema';
export const speedFault = {
  code: 'SPEED_LIMIT',
  severity: 'serious',
  en: 'You exceeded the practice speed limit. Slow down.',
  de: 'Du hast das Übungstempo überschritten. Fahre langsamer.',
} as const;
export type SpeedState = {
  road: string | null;
  seconds: number;
  latched: boolean;
  count: number;
};
export const initialSpeed: SpeedState = {
  road: null,
  seconds: 0,
  latched: false,
  count: 0,
};
export function speedStep(
  state: SpeedState,
  road: string | null,
  limit: number | null,
  speed: number,
  dt: number,
): SpeedState {
  const base =
    road === state.road ? state : { ...state, road, seconds: 0, latched: false };
  if (limit === null || road === null || !Number.isFinite(speed) || speed <= limit)
    return { ...base, seconds: 0, latched: false };
  if (base.latched) return base;
  const seconds = base.seconds + Math.max(0, Math.min(dt, 0.25));
  return {
    ...base,
    seconds,
    latched: seconds >= 1,
    count: base.count + (seconds >= 1 ? 1 : 0),
  };
}
// Conservative road matching: exclude junctions, ambiguous overlaps and unconfigured roads.
export function speedLocator(network: RoadNetwork, limits: Record<string, number>) {
  const segments = network.roads.flatMap((r) => {
    const [a, b, c, d] = r.spline;
    const points = Array.from({ length: 101 }, (_, i) => {
      const t = i / 100,
        s = 1 - t;
      return [0, 1].map(
        (k) =>
          s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * c[k] + t ** 3 * d[k],
      );
    });
    return points.slice(1).map((p, i) => ({
      road: r.id,
      a: points[i],
      b: p,
      width: r.laneWidth * r.lanesPerDirection + (r.bikeLaneWidth ?? 0),
    }));
  });
  return (x: number, z: number) => {
    const { s: chain, t } = project(x, z);
    if (chain >= -0.01 && chain <= motor.length + 0.01 && t >= -3 && t < 23)
      return { road: 'Jmerge-Jexit', limit: 120 };
    const [west, north, east, south] = zone.bounds;
    if (x >= west && x <= east && z >= north && z <= south)
      return { road: 'Rosenhöhe', limit: 30 };
    if (
      network.junctions.some((j) => Math.hypot(x - j.position[0], z - j.position[1]) < 35)
    )
      return null;
    const matches = new Set<string>();
    for (const s of segments) {
      const dx = s.b[0] - s.a[0],
        dz = s.b[1] - s.a[1],
        l = dx * dx + dz * dz;
      if (!l) continue;
      const t = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (z - s.a[1]) * dz) / l));
      if (Math.hypot(x - s.a[0] - t * dx, z - s.a[1] - t * dz) <= s.width)
        matches.add(s.road);
    }
    if (matches.size !== 1) return null;
    const road = [...matches][0],
      limit = zone.limits[zone.gates.indexOf(road)] ?? limits[road];
    return limit === undefined ? null : { road, limit };
  };
}
