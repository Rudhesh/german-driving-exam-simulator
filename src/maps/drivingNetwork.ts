import type { Road, RoadNetwork } from './junctionSchema';

// Spawn on the right-hand through lane, away from junction flares.
export function roadSpawn(road: Road) {
  const [a, b, c, d] = road.spline;
  const t =
      road.id === 'C-C2'
        ? 0.72
        : road.id === 'C2-D'
          ? 0.2
          : road.id === 'F-G'
            ? 0.15
            : 0.5,
    s = 1 - t;
  const point = (i: 0 | 1) =>
    s ** 3 * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t ** 3 * d[i];
  const tangent = (i: 0 | 1) =>
    3 * s * s * (b[i] - a[i]) + 6 * s * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  const dx = tangent(0),
    dz = tangent(1),
    length = Math.hypot(dx, dz);
  if (!length) throw Error('Invalid spawn tangent');
  const offset = road.oneWay
    ? ((road.lanesPerDirection - 1) * road.laneWidth) / 2
    : (road.lanesPerDirection - 0.5) * road.laneWidth;
  const yaw = Math.atan2(-dx, -dz);
  return {
    position: {
      x: point(0) - (dz / length) * offset,
      y: 0.62,
      z: point(1) + (dx / length) * offset,
    },
    rotation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
  };
}
export function trainingStarts(network: RoadNetwork) {
  return ['A-M', 'M-B', 'C2-D', 'E-E1', 'H-I', 'J-Jmerge', 'F-G', 'C2south-R0'].map(
    (id) => {
      const road = network.roads.find((r) => r.id === id);
      if (!road) throw Error(`Missing spawn road ${id}`);
      return road;
    },
  );
}
