import test from 'node:test';
import assert from 'node:assert/strict';
import { engineMix, mirrorSides } from '../src/vehicle/mix.ts';
test('speed increases motor pitch and road noise, braking lowers engine gain', () => {
  const idle = engineMix(0, false, false);
  const fast = engineMix(40, false, false);
  assert.equal(idle.road, 0);
  assert.ok(fast.frequency > idle.frequency && fast.road > 0);
  assert.ok(engineMix(40, false, true).engine < fast.engine);
  assert.deepEqual(engineMix(60, false, false), engineMix(100, false, false));
});
test('reverse whine requires both movement and reverse gear', () => {
  assert.equal(engineMix(0, true, false).whine, 0);
  assert.equal(engineMix(10, false, false).whine, 0);
  assert.ok(engineMix(10, true, false).whine > 0);
});
test('only visible mirrors request rendering', () => {
  assert.deepEqual(mirrorSides(null), [-1, 0, 1]);
  assert.deepEqual(mirrorSides('right'), [1]);
  assert.deepEqual(mirrorSides('left'), [-1]);
  assert.deepEqual(mirrorSides('rear'), [0]);
});
