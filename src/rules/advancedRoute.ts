import type { Road, RoadNetwork } from '../maps/junctionSchema';
import type { locate } from './mockExam';
export const districtLegs = ['C2-C2south', 'C2south-R0', 'R0-R1', 'R1-R2', 'R2-R3'];
export function fullRoute(network: RoadNetwork, loop: Road[]) {
  const roads = districtLegs.map((id) => network.roads.find((r) => r.id === id)!);
  const reverse = [...roads].reverse().map((r) => ({
    ...r,
    id: 'return:' + r.id,
    from: r.to,
    to: r.from,
    spline: [...r.spline].reverse(),
  }));
  const at = loop.findIndex((r) => r.id === 'C2-D');
  return [...loop.slice(0, at), ...roads, ...reverse, ...loop.slice(at)];
}
export function orientMatch(match: ReturnType<typeof locate>, route: Road[]) {
  if (!match?.leg.reverse) return match;
  const reverse = route.find((r) => r.id === 'return:' + match.leg.road.id);
  return reverse
    ? { ...match, t: 1 - match.t, leg: { road: reverse, reverse: false } }
    : match;
}
