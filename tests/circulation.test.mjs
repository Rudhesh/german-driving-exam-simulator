import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { circlePose, entryStep } from '../src/rules/circulation.ts';
import circles from '../src/maps/data/circles.json' with { type: 'json' };
const read = (name) =>
  JSON.parse(readFileSync('public/maps/fahrstadt/' + name + '.json'));
for (const r of circles) {
  const player = (d) => ({ x: r.x - r.edge - d, z: r.z, yaw: -Math.PI / 2 });
  test(r.id + ' allows a safe gap and records a cut-in only at entry', () => {
    const car = circlePose(r, Math.PI + 0.3);
    const approach = entryStep(r, player(2.1), [car], Infinity);
    assert.equal(approach.cue, 'wait');
    assert.equal(approach.fault, false);
    const entry = entryStep(r, player(1.9), [car], approach.front);
    assert.equal(entry.fault, true);
    assert.equal(entryStep(r, player(1.85), [car], entry.front).fault, false);
    assert.equal(entryStep(r, player(2.1), [], 0.2).cue, 'clear');
    assert.equal(entryStep(r, player(1.9), [], 0.2).fault, false);
    assert.equal(
      entryStep(r, { ...player(2.1), yaw: Math.PI / 2 }, [car], 0.2).cue,
      null,
    );
  });
  test(r.id + ' offers both wait and entry windows in a full rotation', () => {
    const cues = new Set();
    for (let i = 0; i < 360; i++) {
      const a = (i * Math.PI) / 180;
      const cars = Array.from({ length: r.count }, (_, k) =>
        circlePose(r, a + k * Math.PI),
      );
      cues.add(entryStep(r, player(5), cars, Infinity).cue);
    }
    assert.deepEqual(cues, new Set(['wait', 'clear']));
  });
}
test('local loops and through routes are connected and respect one-way roads', () => {
  const n = read('network');
  const loops = [...read('traffic'), ...read('district-traffic')];
  assert.equal(loops.length, 13);
  for (const id of ['C2south-R0', 'L-W2', 'K-R3'])
    assert.ok(loops.some(r => r.sections.some(s => s.road === id)), id);
  for (const route of [...loops, ...read('cross-town')]) {
    assert.deepEqual(route.warnings, []);
    route.sections.forEach((s, i) => {
      const r = n.roads.find((r) => r.id === s.road);
      if (r.oneWay) assert.equal(s.junction, r.to);
      if (i === route.sections.length - 1 && !loops.includes(route)) return;
      assert.deepEqual(s.lane.at(-1), s.connector[0]);
      assert.deepEqual(
        s.connector.at(-1),
        route.sections[(i + 1) % route.sections.length].lane[0],
      );
    });
  }
});
test('fleet has seven complete coloured cars plus separate driving body and wheel', () => {
  const bytes = readFileSync('public/models/fleet.glb');
  assert.equal(bytes.length, bytes.readUInt32LE(8));
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  for (const name of [
    'SUV',
    'NormalCar1',
    'NormalCar2',
    'Taxi',
    'Cop',
    'SportsCar',
    'SportsCar2',
    'DrivingBody',
    'DrivingWheel',
  ]) {
    const n = gltf.nodes.find((o) => o.name === name);
    const { POSITION, COLOR_0 } = gltf.meshes[n.mesh].primitives[0].attributes;
    assert.equal(gltf.accessors[POSITION].count, gltf.accessors[COLOR_0].count);
  }
});
