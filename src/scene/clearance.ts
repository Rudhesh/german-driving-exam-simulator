import district from '../maps/data/residential.json' with { type: 'json' };
import type { RoadGeometry } from './FahrstadtSurfaces';
import type { Environment } from './FahrstadtEnvironment';

// Index finished surfaces once. A centreline offset misses flares and side roads.
export function clearance(g: RoadGeometry, env: Environment, entrance: number[]) {
  type Check = (x: number, z: number, r: number) => boolean;
  const cells = new Map<number, Check[]>();
  const cell = (x: number) => Math.floor(x / 8);
  function index(l: number, t: number, r: number, b: number, hit: Check) {
    for (let i = cell(l); i <= cell(r); i++)
      for (let j = cell(t); j <= cell(b); j++) {
        const k = i * 65536 + j;
        let list = cells.get(k);
        if (!list) cells.set(k, (list = []));
        list.push(hit);
      }
  }
  function box(l: number, t: number, r: number, b: number) {
    index(l, t, r, b, (x, z, d) => x + d >= l && x - d <= r && z + d >= t && z - d <= b);
  }
  for (const [x, z, f] of district.plots)
    box(x - 12, z + f * 16 - 11, x + 12, z + f * 16 + 11);
  for (const [x, z, f] of district.sidePlots)
    box(x + f * 16 - 11, z - 12, x + f * 16 + 11, z + 12);
  box(844, 643, 867, 666);
  for (const [x, z] of [
    [780, 475],
    [584, 745],
    [779, 921],
  ])
    box(x - 8, z - 8, x + 8, z + 8);
  for (const p of [...env.parking, ...env.stops])
    box(p.x - p.w / 2, p.z - p.d / 2, p.x + p.w / 2, p.z + p.d / 2);
  const [left, start, right, end] = entrance;
  box(left - 1, start - 1, right + 1, end + 1);
  for (const key of [
    'asphalt',
    'pavement',
    'refugeIslands',
    'splitterIslands',
    'roundaboutCenters',
    'aprons',
    'zebraCrossings',
    'bikeRed',
    'exclusionStripes',
    'crossingGuides',
    'stopLines',
    'yieldLines',
    'turnArrows',
    'bikeMarkings',
    'solidLines',
    'dashedLines',
  ] as const) {
    const v = g[key];
    for (let i = 0; i < v.length; i += 6) {
      const [a, b, c, d, e, f] = v.slice(i, i + 6);
      // Separating axes for a square around the entire rotated plant and a triangle.
      const l = Math.min(a, c, e),
        t = Math.min(b, d, f),
        r = Math.max(a, c, e),
        bottom = Math.max(b, d, f);
      function axis(u: number, w: number) {
        const p = a * u + b * w,
          q = c * u + d * w,
          s = e * u + f * w;
        const min = Math.min(p, q, s),
          max = Math.max(p, q, s),
          extent = Math.abs(u) + Math.abs(w);
        return (x: number, z: number, h: number) =>
          x * u + z * w + h * extent >= min && x * u + z * w - h * extent <= max;
      }
      const ab = axis(b - d, c - a),
        bc = axis(d - f, e - c),
        ca = axis(f - b, a - e);
      index(
        l,
        t,
        r,
        bottom,
        (x, z, h) =>
          x + h >= l &&
          x - h <= r &&
          z + h >= t &&
          z - h <= bottom &&
          ab(x, z, h) &&
          bc(x, z, h) &&
          ca(x, z, h),
      );
    }
  }
  return (x: number, z: number, radius: number) => {
    const h = radius + 0.35;
    for (let i = cell(x - h); i <= cell(x + h); i++)
      for (let j = cell(z - h); j <= cell(z + h); j++) {
        const list = cells.get(i * 65536 + j);
        if (list) for (const hit of list) if (hit(x, z, h)) return false;
      }
    return true;
  };
}
