import test from 'node:test';
import assert from 'node:assert/strict';
import {
  directionStart,
  shortcuts,
  checkDirection,
  board,
} from '../src/vehicle/directions.ts';
import { onStreet } from '../src/scene/streets.ts';
function start(key) {
  const {
    position: { x, z },
    rotation: q,
  } = directionStart(key);
  assert.ok(onStreet(x, z));
  const attempt = checkDirection(null, x, z, -2 * q.w * q.y, 1 - 2 * q.y * q.y, x);
  assert.deepEqual(attempt, { key, result: 'approach' });
  return attempt;
}
test('Practice starts face the junction and have matching signs', () => {
  for (const key of shortcuts) {
    start(key);
    const { x, z, yaw } = board(key);
    const { position: p } = directionStart(key);
    assert.ok((p.x - x) * Math.sin(yaw) + (p.z - z) * Math.cos(yaw) > 0);
  }
});
test('Check the chosen exit, not the initial steering angle', () => {
  for (const [key, x, z, wrongX, wrongZ] of [
    ['straight', 54, -128, 48, -134],
    ['left', 58, -144, 54, -128],
    ['right', -54, -144, -58, -128],
    ['closed', -54, -144, -49, -134],
  ]) {
    const a = start(key);
    assert.equal(checkDirection(a, x, -136, 0, 1, x), a);
    assert.equal(checkDirection(a, x, z, 0, 1, x).result, 'passed');
    assert.equal(
      checkDirection(a, wrongX, wrongZ, 0, -1, key === 'closed' ? -52 : wrongX).result,
      key === 'closed' ? 'blocked' : 'wrong',
    );
  }
});
test('No entry blocks eastbound crossings only and resetting clears the pause', () => {
  const blocked = checkDirection(null, -50, -135, 1, 0, -51);
  assert.equal(blocked.result, 'blocked');
  assert.equal(checkDirection(blocked, -50, -135, 1, 0, -50), blocked);
  assert.equal(checkDirection(null, -51, -138, -1, 0, -50)?.key, 'right');
  assert.equal(checkDirection(null, -50, -80, 1, 0, -51), null);
  assert.equal(checkDirection(null, 1.75, 0, 0, 1, 1.75), null);
});
