import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bay,
  laneX,
  newPullOut,
  updatePull,
  pullFailed,
  passingZ,
} from '../src/vehicle/pullOut.ts';
import { onStreet } from '../src/scene/streets.ts';

function wait(t) {
  const s = newPullOut(true);
  updatePull(s, bay.x, bay.z, 0, 1, true, 0, t);
  return s;
}
test('The bay is connected and practice does not affect free driving', () => {
  assert.ok(onStreet(bay.x, bay.z));
  for (let step = 0; step <= 20; step++)
    assert.ok(onStreet(bay.x + ((laneX - bay.x) * step) / 20, bay.z - step / 2));
  const idle = newPullOut();
  updatePull(idle, 0, 0, 0, 1, false, 10, 1);
  assert.equal(idle.phase, 'idle');
});
test('Reject missing, late and cancelled indication', () => {
  for (const [delay, left] of [
    [0, false],
    [0.2, true],
    [5, false],
  ]) {
    const s = wait(delay);
    updatePull(s, bay.x, bay.z, 0, 1, left, 1, 1 / 60);
    assert.equal(s.phase, 'missing');
  }
});
test('Wait for the entire vehicle and clearance buffer', () => {
  for (const [delay, phase] of [
    [1, 'wait'],
    [3.5, 'alongside'],
    [4.3, 'alongside'],
    [4.4, 'ready'],
  ]) {
    const s = wait(delay);
    assert.equal(s.phase, phase);
    updatePull(s, bay.x, bay.z, 0, 1, true, 1, 1 / 60);
    assert.equal(s.phase, phase === 'ready' ? 'merging' : 'unsafe');
  }
  assert.ok(bay.z - passingZ(4.4) > 7);
});
test('Centre line, end of bay and reverse errors require a retry', () => {
  for (const [x, z, phase] of [
    [-55.4, -109, 'lane'],
    [bay.x, -112.2, 'kerb'],
    [bay.x, bay.z + 0.5, 'reverse'],
  ]) {
    const s = wait(7);
    updatePull(s, x, z, 0, 1, true, 2, 0.2);
    assert.equal(s.phase, phase);
    assert.ok(pullFailed(s.phase));
    updatePull(s, laneX, -110, 0, 1, true, 4, 2);
    assert.equal(s.phase, phase);
  }
});
test('Pass after two continuous metres aligned in the right lane', () => {
  const s = wait(7);
  updatePull(s, laneX, -108, 0, 1, true, 2, 0.5);
  assert.equal(s.phase, 'aligned');
  updatePull(s, laneX, -109, -0.25, 0.968, true, 2, 0.5);
  assert.equal(s.phase, 'merging');
  updatePull(s, laneX, -110, 0, 1, true, 2, 0.5);
  assert.equal(s.phase, 'aligned');
  updatePull(s, laneX, -111, 0, 1, true, 2, 0.5);
  assert.equal(s.phase, 'passed');
  updatePull(s, laneX, -123, 0, 1, false, 4, 3);
  assert.equal(s.phase, 'idle');
});
