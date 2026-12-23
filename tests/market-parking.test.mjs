import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import data from '../src/maps/data/parking.json' with { type: 'json' };
const read = (name) =>
  JSON.parse(
    readFileSync(new URL('../public/maps/fahrstadt/' + name + '.json', import.meta.url)),
  );
test('practice lot stays at the end of its driveway after a map rebuild', () => {
  const env = read('environment'),
    lot = env.parking.find((p) => p.place === 'M');
  assert.deepEqual(lot, { place: 'M', ...data.lot });
  const [x0, z0, x1, z1] = data.entrance;
  assert.ok(z1 > lot.z - lot.d / 2 && x0 >= lot.x - lot.w / 2 && x1 <= lot.x + lot.w / 2);
  for (const item of [...env.buildings, ...env.trees, ...env.stops]) {
    const w = (item.w ?? 0.36) / 2,
      d = (item.d ?? 0.36) / 2;
    assert.ok(item.x + w < x0 || item.x - w > x1 || item.z + d < z0 || item.z - d > z1);
  }
});
test('driveway crosses the pavement on open asphalt', () => {
  const { asphalt, pavement } = read('geometry');
  function contains(mesh, x, z) {
    for (let i = 0; i < mesh.length; i += 6) {
      const [a, b, c, d, e, f] = mesh.slice(i, i + 6);
      const cross = (u, v, w, q) => (w - u) * (z - v) - (q - v) * (x - u);
      const sides = [cross(a, b, c, d), cross(c, d, e, f), cross(e, f, a, b)];
      if (sides.every((s) => s >= 0) || sides.every((s) => s <= 0)) return true;
    }
    return false;
  }
  for (const x of [25, 26.5, 28])
    for (const z of [182.5, 183.5, 184.5, 195, 207.1]) {
      assert.ok(contains(asphalt, x, z));
      assert.ok(!contains(pavement, x, z));
    }
});
