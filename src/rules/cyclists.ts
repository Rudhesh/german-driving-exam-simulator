// Metres; the legal minimum when a motor vehicle overtakes a cyclist (§5 StVO).
export const minimumCyclistGap = (outsideTown: boolean) => (outsideTown ? 2 : 1.5);
export const cyclistGapSafe = (edgeGap: number, outsideTown: boolean) =>
  edgeGap >= minimumCyclistGap(outsideTown);
export type BikePoint = [number, number];
export type BikePath = { points: BikePoint[]; lengths: number[]; length: number };
export function bikePath(points: BikePoint[]): BikePath {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] +
        Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  return { points, lengths, length: lengths.at(-1) ?? 0 };
}
export function bikePose(path: BikePath, distance: number) {
  const d = Math.max(0, Math.min(path.length, distance));
  let i = 1;
  while (i < path.lengths.length - 1 && path.lengths[i] < d) i++;
  const a = path.points[i - 1],
    b = path.points[i],
    span = path.lengths[i] - path.lengths[i - 1];
  const t = span ? (d - path.lengths[i - 1]) / span : 0;
  return {
    x: a[0] + (b[0] - a[0]) * t,
    z: a[1] + (b[1] - a[1]) * t,
    yaw: Math.atan2(a[0] - b[0], a[1] - b[1]),
  };
}
export const cyclistAdvance = (
  distance: number,
  length: number,
  speed: number,
  clearance: number,
  dt: number,
) =>
  Math.min(length, distance + Math.min(Math.max(0, clearance), Math.max(0, speed * dt)));

// A finished ride waits off the carriageway until it can respawn beyond the fog.
export function bikeExit(points: BikePoint[], shared: boolean): BikePoint[] {
  const [x, z] = points.at(-1)!,
    [a, b] = points.at(-2)!;
  const length = Math.hypot(x - a, z - b);
  if (!length) throw Error('Missing bicycle exit direction');
  const dx = (x - a) / length,
    dz = (z - b) / length;
  const offset = shared ? 3.15 : 1.75;
  const exit: BikePoint[] = [];
  for (let i = 1; i <= 12; i++) {
    const t = i / 12,
      side = offset * t * t * (3 - 2 * t);
    exit.push([x + dx * 10 * t - dz * side, z + dz * 10 * t + dx * side]);
  }
  return [...points, ...exit];
}
