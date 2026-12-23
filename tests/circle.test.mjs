import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  arms,
  centre,
  startCircle,
  updateCircle,
  trafficPose,
} from '../src/vehicle/circle.ts';
import { onStreet } from '../src/scene/streets.ts';

function move(s, angle, r, signal = null, dt = 0.1) {
  updateCircle(s, r * Math.sin(angle), centre + r * Math.cos(angle), signal, dt);
}
function enter(a, signal = null) {
  const s = startCircle();
  move(s, a, 30);
  move(s, a, 26);
  assert.equal(s.stage, 'yield');
  move(s, a, 20, null, 5.2);
  assert.equal(s.stage, 'ready');
  move(s, a, 16, signal);
  return s;
}
test('Traffic stays on the road and entry is checked on all three arms', () => {
  for (const a of arms) {
    const s = startCircle();
    move(s, a, 24);
    for (let i = 0; i < 350; i++) {
      const car = trafficPose(s);
      if (car) assert.ok(onStreet(car.x, car.z));
      move(s, a, 24, null, 0.05);
    }
    const early = startCircle();
    move(early, a, 25);
    move(early, a, 16);
    assert.equal(early.stage, 'early');
    assert.equal(enter(a, 'left').stage, 'entrySignal');
    assert.equal(enter(a, 'right').stage, 'entrySignal');
    assert.equal(enter(a).stage, 'inside');
  }
  assert.ok(!onStreet(0, centre));
});
test('Reject clockwise driving, absent and last-moment signals', () => {
  const wrong = enter(0);
  move(wrong, -0.5, 12);
  assert.equal(wrong.stage, 'wrong');
  for (const signal of [null, 'left', 'right']) {
    const s = enter(0);
    move(s, 0.5, 12);
    move(s, 1.3, 13, signal);
    move(s, 1.47, 18, signal);
    assert.equal(s.stage, 'missed');
  }
});
test('First and second exits, angle wrap and signalling past an exit', () => {
  for (const a of arms) {
    const exits = arms
      .filter((b) => b !== a)
      .map((b) => (b - a + 2 * Math.PI) % (2 * Math.PI))
      .sort((x, y) => x - y);
    for (const end of exits) {
      for (const premature of [false, true]) {
        const s = enter(a);
        for (let d = 0.1; d < end - 0.12; d += 0.1)
          move(s, a + d, 11.5, premature || d > end - 0.85 ? 'right' : null);
        move(s, a + end - 0.1, 18, 'right');
        assert.equal(s.stage, premature && end === exits[1] ? 'missed' : 'passed');
      }
    }
  }
});
