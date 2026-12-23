// Pure traffic controller. Distances in metres, speeds in m/s.
export type TrafficCar = { distance: number; speed: number };
export const followingGap = (speed: number) => 4.5 + Math.max(2, speed * 1.8);
export function trafficStep(
  car: TrafficCar,
  limit: number,
  clearance: number,
  dt: number,
): TrafficCar {
  const target = Math.min(limit, Math.sqrt(2 * 3 * Math.max(0, clearance)));
  const speed = Math.max(0, Math.min(target, car.speed + 2 * dt));
  const travel = Math.min(Math.max(0, clearance), speed * dt);
  return { distance: car.distance + travel, speed: dt > 0 ? travel / dt : car.speed };
}
export function mayEnter(
  signal: string | undefined,
  occupied: boolean,
  mustStop: boolean,
  stopped: boolean,
) {
  return (
    !occupied && (signal === undefined || signal === 'green') && (!mustStop || stopped)
  );
}

type Point = [number, number];
type Lane = { road: string; lane: Point[]; connector: Point[] };
// Join the route travelling in the same direction, retaining its signals and stop lines.
export function continueLesson<T extends Lane>(
  routes: { sections: T[] }[],
  exit: string,
  points: Point[],
) {
  const [x, z] = points.at(-1)!,
    [a, b] = points.at(-2)!;
  for (const { sections } of routes) {
    const index = sections.findIndex((s) => s.road === exit);
    if (index < 0) continue;
    const section = sections[index],
      [u, v] = section.lane[0],
      [w, h] = section.lane.at(-1)!;
    if ((w - u) * (x - a) + (h - v) * (z - b) <= 0) continue;
    const onward = section.lane.filter(
      ([px, pz]) => (px - x) * (x - a) + (pz - z) * (z - b) > 0.01,
    );
    return [{ ...section, lane: [...points, ...onward] }, ...sections.slice(index + 1)];
  }
  throw Error('Missing continuation for priority traffic on ' + exit);
}
