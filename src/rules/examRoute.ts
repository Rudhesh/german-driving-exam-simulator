import type { RoadNetwork, Road } from '../maps/junctionSchema';
export type Cue = { road: string; en: string; de: string };
export type RouteState = { index: number; complete: boolean };
export const initialRoute: RouteState = { index: 0, complete: false };
export function routeRoads(network: RoadNetwork, cues: Cue[]): Road[] {
  return cues.map((cue, i) => {
    const road = network.roads.find(r => r.id === cue.road);
    if (!road || (i && network.roads.find(r => r.id === cues[i-1].road)?.to !== road.from)) throw Error(`Disconnected route: ${cue.road}`);
    return road;
  });
}
// Check the middle of the expected road, not the junction shared with other roads.
export function checkpoint(road: Road) {
  const [a,b,c,d] = road.spline;
  return {x:(a[0]+3*b[0]+3*c[0]+d[0])/8,z:(a[1]+3*b[1]+3*c[1]+d[1])/8};
}
export function advanceRoute(state: RouteState, roads: Road[], x: number, z: number): RouteState {
  if (state.complete || !roads[state.index]) return state;
  const p = checkpoint(roads[state.index]);
  if (Math.hypot(x-p.x,z-p.z)>12) return state;
  return {index:state.index+1,complete:state.index+1===roads.length};
}
