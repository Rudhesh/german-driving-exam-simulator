import test from 'node:test';
import assert from 'node:assert/strict';
import { signalState } from '../src/maps/signalPlan.ts';
import { initialPed, pedestrianFaultStep, signalWalk } from '../src/rules/pedestrians.ts';
import data from '../public/maps/fahrstadt/pedestrians.json' with { type: 'json' };
import signals from '../public/maps/fahrstadt/infrastructure.json' with { type: 'json' };
const walks = data.routes.filter((r) => r.kind === 'signal');
test('every light has a pedestrian travelling both ways only on solid red', () => {
  assert.equal(walks.length, signals.heads.length);
  for (const h of signals.heads) {
    const {
      points: [a, b],
      timing,
    } = walks.find((r) => r.id === 'signal-' + h.junction + '-' + h.road);
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const directions = new Set();
    let prev;
    for (let i = 0; i < 60 * 48; i++) {
      const t = i / 60;
      const s = signalWalk(t, length, timing);
      if (prev) assert.ok(Math.abs(s.distance - prev.distance) < 0.024);
      prev = s;
      if (!s.crossing) continue;
      assert.equal(signalState(signals.plans[h.junction], h.group, t), 'red');
      directions.add(s.reverse);
    }
    assert.equal(directions.size, 2);
  }
});
test('north exercise scores entry during crossing and permits passing a waiting actor on green', () => {
  const route = walks.find((r) => r.id === 'signal-B-B-Bnorth');
  for (const [seconds, expected] of [
    [2, true],
    [10, false],
  ]) {
    const q = { x: 238.625, z: 166.65, yaw: Math.PI, seconds, reset: 0 };
    const crossing = signalWalk(seconds, 6.34, route.timing).crossing;
    const result = pedestrianFaultStep(
      initialPed(),
      { ...q, z: 166.4, seconds: seconds - 0.05 },
      q,
      route,
      { crossing, waiting: false, visible: true },
    );
    assert.equal(result.fault, expected);
  }
});

test('character includes both clips and visible surfaces', async () => {
  const { readFileSync } = await import('node:fs');
  const glb = readFileSync('public/town/walker.glb');
  assert.equal(glb.readUInt32LE(8), glb.length);
  const asset = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  assert.deepEqual(asset.animations.map((a) => a.name).sort(), ['Idle', 'Walk']);
  assert.ok(
    asset.materials.every((m) => m.pbrMetallicRoughness.baseColorFactor[3] === 1),
  );
});
