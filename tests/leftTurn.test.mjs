import test from 'node:test';
import assert from 'node:assert/strict';
import { newTurn, updateTurn, failedTurn, turnZ } from '../src/vehicle/leftTurn.ts';

function approach(dt = 2) {
  const s = newTurn(true);
  updateTurn(s, 1.55, turnZ + 6, 0, true, dt);
  return s;
}
test('Only the dedicated exercise evaluates left turns', () => {
  const s = newTurn();
  updateTurn(s, 1.5, turnZ, 0, false, 2);
  assert.equal(s.phase, 'idle');
});
test('Require an early, sustained left signal', () => {
  assert.equal(approach(0.1).phase, 'missing');
  const s = approach();
  updateTurn(s, 1.55, turnZ + 5, 0, false, 0.2);
  assert.equal(s.phase, 'missing');
  assert.ok(failedTurn(s.phase));
});
test('Distinguish lane position and an early cut', () => {
  for (const [x, d, expected] of [
    [2.6, 7, 'wide'],
    [0.6, 7, 'encroach'],
    [0.6, 5, 'cut'],
  ]) {
    const s = approach(8);
    updateTurn(s, x, turnZ + d, 0, true, 0.1);
    assert.equal(s.phase, expected);
  }
});
test('The gap between vehicles is not clearance', () => {
  const s = approach();
  assert.equal(s.phase, 'giveWay');
  updateTurn(s, 1.55, turnZ + 5, 0, true, 2.4);
  assert.equal(s.phase, 'second');
  updateTurn(s, 1.1, turnZ + 3, -0.5, true, 0.1);
  assert.equal(s.phase, 'early');
  updateTurn(s, -9, turnZ - 1.6, -1, true, 10);
  assert.equal(s.phase, 'early');
});
test('Evaluate exit direction and lane only after both cars clear', () => {
  for (const [d, expected] of [
    [-1.75, 'passed'],
    [1.75, 'wrongLane'],
  ]) {
    const s = approach(7);
    assert.equal(s.phase, 'clear');
    updateTurn(s, 1.1, turnZ + 3, -0.5, true, 0.2);
    assert.equal(s.phase, 'turning');
    updateTurn(s, -9, turnZ + d, -1, true, 2);
    assert.equal(s.phase, expected);
  }
  const s = approach(7);
  updateTurn(s, 1.55, turnZ - 6, 0, true, 2);
  assert.equal(s.phase, 'wrongExit');
});
