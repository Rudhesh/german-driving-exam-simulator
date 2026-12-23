import test from 'node:test';
import assert from 'node:assert/strict';
import { archive, duration, modes, randomMode } from '../src/vehicle/session.ts';
test('random exercise covers all 11 lessons and avoids the current exercise', () => {
  assert.equal(modes.length, 11);
  for (const current of [false, ...modes]) {
    const eligible = modes.filter((m) => m !== current);
    assert.deepEqual(
      eligible.map((_, i) => randomMode(current, (i + 0.5) / eligible.length)),
      eligible,
    );
  }
});
test('opening the menu does not create a result and history keeps the last five', () => {
  let history = archive([], 0, false);
  assert.deepEqual(history, []);
  for (let n = 1; n <= 7; n++) history = archive(history, n, true);
  assert.deepEqual(history, [7, 6, 5, 4, 3]);
});
test('driving time rolls over at a minute', () => {
  assert.equal(duration(59.99), '0m 59s');
  assert.equal(duration(60), '1m 0s');
});
