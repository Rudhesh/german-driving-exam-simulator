import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { continueLesson, mayEnter } from '../src/rules/traffic.ts';
import { bikeExit } from '../src/rules/cyclists.ts';
import {
  occupiesCrossing,
  journeyStep,
  newJourney,
  shouldRelease,
} from '../src/rules/pedestrianJourney.ts';
import { signalState } from '../src/maps/signalPlan.ts';
const read = (name) =>
  JSON.parse(
    readFileSync(new URL('../public/maps/fahrstadt/' + name + '.json', import.meta.url)),
  );
test('pavement users cannot hold a junction through green phases', () => {
  assert.equal(occupiesCrossing({ waiting: false, crossing: false }), false);
  assert.equal(occupiesCrossing({ waiting: true, crossing: false }), true);
  assert.equal(occupiesCrossing({ waiting: false, crossing: true }), true);
  for (const plan of Object.values(read('infrastructure').plans))
    for (const group of plan.groups) {
      const states = Array.from({ length: 32 }, (_, i) => signalState(plan, group, i));
      assert.equal(
        states.filter((s) => mayEnter(s, false, false, false)).length,
        2 * plan.green,
      );
      assert.ok(states.every((s) => !mayEnter(s, true, false, false)));
    }
});
test('a queue releases the school pedestrian even when the learner is beyond the trigger', () => {
  const r = read('pedestrians').routes.find((r) => r.id === 'school-crossing');
  const [x, z] = r.points[0];
  const cars = [{ x: x - 9, z: z + 2 }];
  const requested = shouldRelease(42, r.trigger, { x, z }, cars);
  assert.ok(requested);
  assert.ok(!shouldRelease(42, r.trigger, { x, z }, []));
  let state = newJourney();
  for (let i = 0; i < 200; i++)
    state = journeyStep(state, 0.1, 1.28, 5, 18.8, 6.8, i / 10, requested);
  assert.ok(state.done);
  const timed = journeyStep(
    { ...newJourney(), distance: 5 },
    0.1,
    1.28,
    5,
    18.8,
    6.8,
    3,
    true,
    { period: 16, redStart: 7, redDuration: 9 },
  );
  assert.equal(timed.released, false);
});
test('all eight bicycle destinations leave the adjacent driving lane clear', () => {
  const routes = read('cyclists');
  assert.equal(routes.length, 8);
  for (const r of routes) {
    const shared = r.kind === 'mixed',
      extended = bikeExit(r.points, shared);
    const [x, z] = r.points.at(-1),
      [a, b] = r.points.at(-2),
      [u, v] = extended.at(-1);
    const side = ((x - a) * (v - z) - (z - b) * (u - x)) / Math.hypot(x - a, z - b);
    assert.ok(side + (shared ? 0.575 : 2.4) > 3, r.id);
  }
});
test('priority cars merge into connected through routes and retain traffic controls', () => {
  const routes = [...read('traffic'), ...read('district-traffic'), ...read('cross-town')];
  for (const r of read('priority-traffic')) {
    const sections = continueLesson(routes, r.exit, r.points);
    assert.ok(sections.length > 1);
    assert.deepEqual(sections[0].lane.slice(0, r.points.length), r.points);
    assert.deepEqual(sections[0].lane.at(-1), sections[0].connector[0]);
    assert.deepEqual(sections[0].connector.at(-1), sections[1].lane[0]);
    if (r.direction < 0) assert.equal(sections[0].junction, 'B2');
  }
});
