import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clearance } from '../src/scene/clearance.ts';
import { vergeLayout } from '../src/scene/vergeLayout.ts';
const load = (name) =>
  JSON.parse(readFileSync('public/maps/fahrstadt/' + name + '.json'));
const g = load('geometry'),
  env = load('environment'),
  network = load('network');
const { entrance } = JSON.parse(readFileSync('src/maps/data/parking.json'));
const clear = clearance(g, env, entrance);
test('driveway, lot, kerb, and each crossing stripe stay clear', () => {
  for (const z of [182, 185, 197, 207, 215]) assert.equal(clear(26, z, 0.08), false);
  assert.equal(clear(22, 195, 0.8), false);
  assert.equal(clear(0, 90, 0.1), false);
  assert.equal(clear(4, 90, 0.1), false);
  for (let i = 0; i < g.zebraCrossings.length; i += 6)
    assert.equal(clear(g.zebraCrossings[i], g.zebraCrossings[i + 1], 0.1), false);
});
for (const high of [false, true])
  test('all roadside plants clear paving, high=' + high, () => {
    const items = [...vergeLayout(network, env, high, clear).values()].flat();
    const plants = items.filter(([k, , , y]) => k === 'leaf' || (k === 'tip' && y < 1));
    assert.ok(plants.length > 100);
    for (const [, , x, , z, w, , d] of plants)
      assert.ok(clear(x, z, Math.hypot(w, d) / 2));
  });
