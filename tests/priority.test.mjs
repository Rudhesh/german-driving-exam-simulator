import test from 'node:test';
import assert from 'node:assert/strict';
import { initialLesson, advanceLesson, crossZ } from '../src/vehicle/priority.ts';
const drive = (state, x, dt = 1 / 60) => advanceLesson(state, x, -106.25, 1, dt);
test('Only the eastbound approach triggers cross traffic', () => {
  for (const [x, z, east] of [
    [56, -95, 0],
    [56, -120, 0],
    [42, -110, -1],
    [0, -108, 1],
    [42, -80, 1],
  ])
    assert.equal(advanceLesson(initialLesson(), x, z, east, 1 / 60).phase, 'idle');
  assert.equal(drive(initialLesson(), 29).phase, 'approach');
  assert.equal(drive(initialLesson(), 36).phase, 'yield');
});
test('Entering early pauses the attempt until reset', () => {
  const state = drive(initialLesson(), 50.6);
  assert.equal(state.phase, 'early');
  assert.equal(drive(state, 50.6, 10).phase, 'early');
  assert.equal(drive(initialLesson(), 29).phase, 'approach');
});
test('Allow a rolling yield after the rear clears the far edge', () => {
  let state = initialLesson();
  for (let i = 0; i < 330; i++) state = drive(state, 36 + i * 0.04);
  assert.ok(crossZ(state.seconds) + 2 <= -111.5);
  assert.equal(state.phase, 'clear');
  assert.equal(drive(state, 50.6).phase, 'passed');
  assert.equal(drive(state, 20).phase, 'idle');
});
test('A long wait does not restart the scenario under the front bumper', () => {
  const state = drive(drive(initialLesson(), 45, 20), 51);
  assert.equal(state.phase, 'passed');
  assert.equal(drive(state, 51).phase, 'passed');
});
