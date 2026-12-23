import test from 'node:test';
import assert from 'node:assert/strict';
import {
  contact,
  newParking,
  spaces,
  tickParking,
  parkedCars,
} from '../src/vehicle/parking.ts';
import { onStreet } from '../src/scene/streets.ts';

for (const [mode, g] of Object.entries(spaces)) {
  test(mode + ' requires reverse travel near the bay and a continuous stop', () => {
    const p = newParking(mode);
    assert.ok(onStreet(g.start.x, g.start.z));
    assert.ok(!contact(g.start.x, g.start.z, 0));
    tickParking(p, g.start.x, g.start.z, 0, 1.5, true, 2);
    tickParking(p, g.x, g.z, g.yaw, 0, false, 1);
    assert.equal(p.phase, 'backIn');
    tickParking(
      p,
      g.x - 2 * Math.sin(g.yaw),
      g.z - 2 * Math.cos(g.yaw),
      g.yaw,
      1.5,
      true,
      1,
    );
    tickParking(p, g.x, g.z, g.yaw, 0, true, 0.5);
    assert.equal(p.phase, 'brake');
    tickParking(p, g.x, g.z, g.yaw, 0.3, true, 0.1);
    tickParking(p, g.x, g.z, g.yaw, 0, false, 0.5);
    assert.equal(p.phase, 'brake');
    tickParking(p, g.x, g.z, g.yaw, 0, false, 0.3);
    assert.equal(p.phase, 'passed');
  });
  test(mode + ' checks full footprint and angle', () => {
    const p = newParking(mode);
    p.reversed = 2;
    tickParking(p, g.x, g.z, g.yaw + 0.19, 0, false, 1);
    assert.equal(p.phase, 'align');
    tickParking(p, g.x + Math.cos(g.yaw), g.z - Math.sin(g.yaw), g.yaw, 0, false, 1);
    assert.equal(p.phase, 'adjust');
    tickParking(p, g.x, g.z, g.yaw + Math.PI, 0, false, 1);
    assert.equal(p.phase, 'align');
  });
}
test('Parked cars detect side contact and angled corners, leaving adjacent space clear', () => {
  for (const c of parkedCars) assert.ok(contact(c.x, c.z, c.yaw));
  assert.ok(!contact(65.5, -158.5, 0));
  assert.ok(contact(65.5, -158.5, Math.PI / 4));
  assert.ok(!contact(65, -151.5, Math.PI / 3));
  const p = newParking('parallel');
  tickParking(p, 68, -158, 0, 1, true, 1);
  tickParking(p, 68, -151.5, 0, 0, false, 1);
  assert.equal(p.phase, 'hit');
});
