import test from 'node:test';
import assert from 'node:assert/strict';
import { recorder, frameAt } from '../src/vehicle/replay.ts';
import { attempt, deduct } from '../src/vehicle/score.ts';
test('clip retains the last eight seconds including exact fault frame', () => {
  const tape = recorder();
  for (let n = 0; n <= 1201; n++) tape.record({ time: n / 60, x: n });
  const clip = tape.clip();
  assert.equal(clip.at(-1).x, 1201);
  assert.equal(clip[0].x, 726);
  assert.equal(clip.length, 81);
});
test('consecutive mistakes preserve earlier positions and reset isolates attempts', () => {
  const tape = recorder();
  tape.record({ time: 0, x: 1 });
  const first = deduct(attempt('test'), 'first', 10, 0, tape.clip());
  for (let i = 1; i < 200; i++) tape.record({ time: i, x: i });
  assert.deepEqual(first.mistakes[0].clip, [{ time: 0, x: 1 }]);
  assert.deepEqual(recorder().clip(), []);
});
test('scrubbing clamps to endpoints and never shows a later frame early', () => {
  const clip = [{ time: 10 }, { time: 10.1 }, { time: 10.13 }];
  assert.equal(frameAt(clip, 9), 0);
  assert.equal(frameAt(clip, 10.12), 1);
  assert.equal(frameAt(clip, 10.13), 2);
  assert.equal(frameAt(clip, 20), 2);
});
