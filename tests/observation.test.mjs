import test from 'node:test';
import assert from 'node:assert/strict';
import { assess, status } from '../src/vehicle/observation.ts';

test('mirrors remain valid through eight seconds and shoulders through four', () => {
  const history = { left: 0, shoulderLeft: 4000 };
  for (const look of ['left', 'shoulderLeft']) {
    assert.equal(status(look, history, 8000), 'recent');
    assert.equal(status(look, history, 8001), 'expired');
  }
});
test('opposite side cannot substitute for a directional check', () => {
  const left = { rear: 50, left: 80, shoulderLeft: 120 };
  assert.equal(assess('left', left, 300), 'Checks complete');
  assert.equal(assess('right', left, 300), 'Missed O M');
});
test('reverse requires both sides and distinguishes stale from missing checks', () => {
  const history = { rear: 2000, left: 3500, right: 4000, shoulderRight: 100 };
  assert.equal(assess('reverse', history, 6000), 'Missed N · Recheck M');
  assert.equal(
    assess('reverse', { ...history, shoulderLeft: 5000, shoulderRight: 5600 }, 6000),
    'Checks complete',
  );
});
