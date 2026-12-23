import test from 'node:test';
import assert from 'node:assert/strict';
import { attempt, deduct, speedMonitor } from '../src/vehicle/score.ts';
test('deductions preserve previous state and log most recent first', () => {
  const first = attempt('Parking');
  const next = deduct(deduct(first, 'Observation', 10, 1.8), 'Contact', 25, 5.6);
  assert.equal(first.points, 100);
  assert.equal(first.mistakes.length, 0);
  assert.equal(next.points, 65);
  assert.deepEqual(next.mistakes[0], { reason: 'Contact', cost: 25, seconds: 5 });
});
test('score floors at zero and logged losses reconcile', () => {
  let run = attempt('Drive');
  for (let i = 0; i < 12; i++) run = deduct(run, 'test', 10, i);
  assert.equal(run.points, 0);
  assert.equal(
    run.mistakes.reduce((sum, m) => sum + m.cost, 0),
    100,
  );
});
test('a short spike costs nothing and continuous excess incurs one penalty', () => {
  const tick = speedMonitor();
  assert.equal(tick(51, 50, 0.9), false);
  tick(50, 50, 0.1);
  assert.equal(tick(51, 50, 0.5), false);
  assert.equal(tick(51, 50, 0.5), true);
  for (let i = 0; i < 300; i++) assert.equal(tick(65, 50, 1 / 60), false);
});
test('a second speeding event requires a full second back within the limit', () => {
  const tick = speedMonitor();
  assert.ok(tick(40, 30, 1));
  tick(30, 30, 0.9);
  assert.equal(tick(40, 30, 1), false);
  tick(40, 50, 1);
  assert.ok(tick(40, 30, 1));
});
