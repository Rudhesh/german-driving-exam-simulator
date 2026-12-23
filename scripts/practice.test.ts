import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import type { PracticeMap } from '../src/maps/schema';

const m: PracticeMap = JSON.parse(readFileSync('public/maps/vechta/map.json', 'utf8'));
test('practice circuit closes along retained road edges', () => {
  const edges = new Set<string>();
  for (const w of m.roads)
    w.nodes.slice(1).forEach((b, i) => {
      const a = w.nodes[i];
      edges.add([a, b].join());
      edges.add([b, a].join());
    });
  const r = m.practice.loop;
  expect(r[0]).toBe(r.at(-1));
  expect(new Set(r).size).toBe(r.length - 1);
  r.slice(1).forEach((b, i) => expect(edges.has([r[i], b].join())).toBe(true));
  const rail = m.crossings.filter(
    (a) => r.includes(a.point) && a.tags.railway === 'level_crossing',
  );
  expect(rail.length).toBe(m.practice.targets.railCrossings);
  for (const a of rail) {
    expect(r).toContain(a.point);
    expect(m.railways.some((w) => w.nodes.includes(a.point))).toBe(true);
  }
});
test('all feature references resolve in the practice map', () => {
  const used = new Set(
    [...m.roads, ...m.railways, ...m.buildings, ...m.parking].flatMap((w) => w.nodes),
  );
  for (const a of [...m.crossings, ...m.signs, ...m.signals]) used.add(a.point);
  expect([...used].every((i) => m.points[i])).toBe(true);
});
test('published features respect both route corridors and configured caps', () => {
  const cfg = JSON.parse(readFileSync('scripts/practice.json', 'utf8'));
  const { loop, town, counts } = m.practice;
  const edges = [loop, town.loop].flatMap((route) =>
    route.slice(1).map((b, i) => [route[i], b]),
  );
  function near(i: number) {
    const [, x, z] = m.points[i];
    return edges.some(([a, b]) => {
      const [, u, v] = m.points[a],
        [, s, t] = m.points[b];
      const dx = s - u,
        dz = t - v;
      const fraction = Math.max(
        0,
        Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)),
      );
      return (
        Math.hypot(x - u - fraction * dx, z - v - fraction * dz) <=
        cfg.featureRadiusMetres
      );
    });
  }
  for (const key of ['signals', 'signs', 'parking', 'buildings'] as const) {
    expect(counts[key]).toBe(m[key].length);
    expect(counts[key]).toBeLessThanOrEqual(cfg.targets[key]);
    for (const item of m[key])
      expect(('nodes' in item ? item.nodes : [item.point]).every(near)).toBe(true);
  }
  expect(counts.totalSigns).toBe(
    m.signs.length + town.streets.flatMap((s) => s.signs).length,
  );
});
