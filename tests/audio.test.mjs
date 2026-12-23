import { test } from 'node:test';
import assert from 'node:assert/strict';
import { driveMix, passMix } from '../src/vehicle/mix.ts';
import { statSync } from 'node:fs';
test('motor settles to idle and revs fall on an upshift', () => {
  const drive = (s) => driveMix(s, false, true, false);
  assert.equal(drive(0).rpm, 850);
  assert.ok(drive(18).rpm < drive(17).rpm);
  assert.ok(drive(40).rpm > driveMix(40, false, true, true).rpm);
  assert.ok(drive(120).wind > drive(60).wind);
  assert.equal(driveMix(20, true, true, false).gear, 0);
});
test('passing traffic follows listener orientation and distance', () => {
  assert.ok(passMix(3, 0, 0, 10).pan > 0);
  assert.ok(passMix(3, 0, Math.PI, 10).pan < 0);
  assert.ok(passMix(4, 0, 0, 10).level > passMix(29, 0, 0, 10).level);
  assert.equal(passMix(40, 0, 0, 10).level, 0);
  assert.equal(passMix(3, 0, 0, 0).level, 0);
});
test('all vehicle and town recordings ship with the game', () => {
  for (const id of [
    'engine',
    'horn',
    'ignition',
    'radio',
    'rail',
    'town',
    'tick',
    'tock',
  ])
    assert.ok(
      statSync(new URL('../public/audio/' + id + '.mp3', import.meta.url)).size > 1000,
    );
});
