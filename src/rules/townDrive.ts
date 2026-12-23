import type { PracticeMap } from '../maps/schema';
import { checkOneWay } from './oneWay';
export function monitor(map: PracticeMap) {
  const { streets } = map.practice.town;
  let prior = '',
    latched = false,
    stopped = false;
  return (x: number, z: number, vx: number, vz: number, reverse: boolean) => {
    let best = 3.1,
      along = 0,
      from = 0,
      to = 0,
      name = '';
    for (const s of streets)
      for (let i = 1; i < s.nodes.length; i++) {
        const a = s.nodes[i - 1],
          b = s.nodes[i];
        const [, ax, az] = map.points[a],
          [, bx, bz] = map.points[b];
        const dx = bx - ax,
          dz = bz - az,
          len = Math.hypot(dx, dz);
        const p = ((x - ax) * dx + (z - az) * dz) / len;
        if (p < 0 || p > len) continue;
        const dist = Math.abs((x - ax) * dz - (z - az) * dx) / len;
        if (dist < best) {
          best = dist;
          along = (vx * dx + vz * dz) / len;
          from = b;
          to = a;
          name = s.name;
        }
      }
    if (!name) {
      latched = false;
      prior = '';
      stopped = false;
      return;
    }
    const entering = name !== prior;
    if (Math.hypot(vx, vz) < 0.12 && !entering) stopped = true;
    if (along > 0.6) {
      latched = false;
      stopped = false;
      prior = name;
    }
    if (along >= -0.45 || latched) return;
    latched = true;
    prior = name;
    return checkOneWay(streets, {
      from,
      to,
      entering,
      action: reverse ? 'reverse' : stopped ? 'turnAfterStop' : 'drive',
    });
  };
}
