import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newRail,
  railMotion,
  tickRail,
  railZ,
  stopDistance,
} from '../src/vehicle/rail.ts';

test('Signals protect the entire train and both barrier movements', () => {
  assert.ok(railMotion(1).amber);
  assert.ok(railMotion(2).red);
  for (let i = 0; i <= 780; i++) {
    const t = i / 60;
    const m = railMotion(t);
    if (Math.abs(m.trainX) < 24) assert.equal(m.angle, 0);
    if (m.angle < 1.53) assert.ok(m.red);
    assert.ok(!(m.red && m.amber));
  }
  assert.equal(railMotion(13).angle, 1.53);
  assert.equal(railMotion(13).red, false);
});
for (const side of [1, -1]) {
  const z = (d) => railZ + side * d;
  test('Wait for a complete opening and clear the rear bumper, side ' + side, () => {
    const s = newRail();
    for (const [d, dt, speed, phase] of [
      [27, 1, 6, 'approach'],
      [23, 1, 6, 'amber'],
      [14, 1.5, 4, 'red'],
      [10, 1, 0, 'waiting'],
      [10, 4, 0, 'train'],
      [10, 4, 0, 'opening'],
      [10, 2, 0, 'clear'],
      [0, 1, 5, 'crossing'],
      [-8.9, 1, 6, 'crossing'],
      [-9.1, 0.1, 6, 'passed'],
      [-18, 1, 6, 'passed'],
      [-31, 2, 6, 'idle'],
    ]) {
      tickRail(s, z(d), speed, dt);
      assert.equal(s.phase, phase);
    }
  });
  test('Block early entry including while barriers rise, side ' + side, () => {
    for (const t of [1.5, 3, 7, 12.9]) {
      const s = newRail();
      tickRail(s, z(stopDistance + 2), 0, t);
      assert.notEqual(s.phase, 'early');
      tickRail(s, z(stopDistance + 1.95), 1, 0.02);
      assert.equal(s.phase, 'early');
      tickRail(s, z(0), 0, 20);
      assert.equal(s.phase, 'early');
    }
  });
}
test('A stop on the rails gets feedback rather than a clean pass', () => {
  const s = newRail();
  tickRail(s, railZ + 12, 0, 14);
  tickRail(s, railZ, 0, 1);
  assert.equal(s.phase, 'stopped');
  tickRail(s, railZ - 12, 5, 3);
  assert.equal(s.phase, 'review');
});
