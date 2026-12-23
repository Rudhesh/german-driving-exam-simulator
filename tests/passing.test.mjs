import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passingStep } from '../src/rules/overtaking.ts';
const bike = {
  x: 2,
  z: -10,
  yaw: 0,
  speedMps: 4,
  shared: true,
  road: 'C2-D',
  junctionDistance: 80,
};
const c = { x: 0, z: 0, yaw: 0, speedMps: 10, seconds: 1, reset: 0 },
  p = { ...c, z: 1, seconds: 0.9 };
const car = { x: -1, z: -42, yaw: Math.PI, speedMps: 8, road: bike.road };
const step = (cars, b = bike, prev = p, s = 'following') =>
  passingStep(s, prev, c, b, cars);
test('closing traffic creates one serious warning per pass', () => {
  const first = step([car]);
  assert.equal(first.fault, 'PASS_TRAFFIC');
  assert.equal(step([car], bike, p, first.state).fault, undefined);
});
test('safe pass, unrelated traffic and ordinary following are ignored', () => {
  for (const patch of [{ yaw: 0 }, { z: 5 }, { z: -110 }, { road: 'other' }, { x: -6 }])
    assert.equal(step([{ ...car, ...patch }]).fault, undefined);
  for (const patch of [{ shared: false }, { x: 0.5 }, { yaw: Math.PI }, { speedMps: 11 }])
    assert.equal(step([car], { ...bike, ...patch }).fault, undefined);
  assert.equal(step([car], bike, { ...p, reset: 1 }).state, 'idle');
});
test('insufficient room to merge before junction', () =>
  assert.equal(step([], { ...bike, junctionDistance: 25 }).fault, 'PASS_JUNCTION'));
import { readFileSync } from 'node:fs';
test('opposing school route follows continuous two-way streets', () => {
  const read = (name) =>
    JSON.parse(
      readFileSync(
        new URL('../public/maps/fahrstadt/' + name + '.json', import.meta.url),
      ),
    );
  const { sections } = read('school-traffic'),
    network = read('network');
  assert.deepEqual(
    sections.map((s) => s.road),
    ['C2-D', 'C-C2', 'B2-C'],
  );
  sections.forEach((s, i) => {
    const r = network.roads.find((r) => r.id === s.road);
    assert.equal(r.oneWay, false);
    assert.equal(r.from, s.junction);
    if (i + 1 < sections.length) {
      assert.deepEqual(s.connector[0], s.lane.at(-1));
      assert.deepEqual(s.connector.at(-1), sections[i + 1].lane[0]);
    }
  });
});
