import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  initialCrossing,
  closed,
  crossingStep,
  trainClearance,
} from '../src/rules/fahrstadtRail.ts';
import site from '../src/maps/data/rail-crossing.json' with { type: 'json' };
for (const side of [-1, 1])
  test('warn, wait, open and cross from side ' + side, () => {
    const s = initialCrossing(),
      step = (d, speed) =>
        crossingStep(s, site.x - d * side, site.z, speed * side, 1 / 60);
    step(45, 0);
    assert.equal(s.time, 0);
    step(44, 4);
    assert.ok(closed(s));
    for (let i = 0; i < 790; i++) step(10, 0);
    assert.equal(closed(s), false);
    step(5, 3);
    step(-10, 6);
    assert.ok(!s.early && !s.stopped);
    step(-80, 10);
    assert.deepEqual(s, initialCrossing());
  });
test('early entry, stopping on rails, AI clearance', () => {
  const s = initialCrossing();
  crossingStep(s, site.x - 35, site.z, 10, 0.1);
  crossingStep(s, site.x - 8, site.z, 5, 0.1);
  assert.ok(s.early);
  for (let i = 0; i < 8; i++) crossingStep(s, site.x, site.z, 0, 0.1);
  assert.ok(s.stopped);
  assert.equal(trainClearance(site.road, site.x - 9, true), 0);
  assert.equal(trainClearance(site.road, site.x - 9, false), Infinity);
  assert.equal(trainClearance('other', site.x - 9, true), Infinity);
});
