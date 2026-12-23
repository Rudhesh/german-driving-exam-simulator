import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approaches, signPose, upcoming } from '../src/scene/junctions.ts';
import { section } from '../src/rules/lanes.ts';
import { onStreet } from '../src/scene/streets.ts';

test('Placement and reminders for each incoming lane', () => {
  assert.equal(approaches.length, 11);
  for (const a of approaches) {
    const { x, z, yaw } = signPose(a);
    const right = Math.cos(yaw),
      back = Math.sin(yaw);
    const edge = section(z);
    assert.ok(x < edge.west || x > edge.east);
    if (a.kind !== 'priority') assert.ok(Math.abs(Math.abs(z - a.z) - 4.25) < 1e-6);
    const laneX = right * 1.75 + back * 14;
    const laneZ = a.z - back * 1.75 + right * 14;
    assert.ok(onStreet(laneX, laneZ));
    assert.equal(upcoming(laneX, laneZ, a.heading), a);
    assert.notEqual(upcoming(laneX, laneZ, a.heading + 180)?.z, a.z);
    assert.equal(upcoming(0, a.z, a.heading), undefined);
  }
});
test('Main road and side street assignments', () => {
  assert.equal(upcoming(2, -65, 0)?.kind, 'priority');
  assert.equal(upcoming(-2, -150, -180)?.kind, 'priority');
  assert.equal(upcoming(14, -82, -90)?.kind, 'stop');
  assert.equal(upcoming(-14, -78, 90)?.kind, 'yield');
  assert.equal(upcoming(14, -110, -90)?.kind, 'stop');
  assert.equal(upcoming(14, -138, -90)?.kind, 'yield');
  assert.equal(upcoming(-14, -134, 90)?.kind, 'stop');
  assert.equal(upcoming(42, -106, 90), undefined);
});
