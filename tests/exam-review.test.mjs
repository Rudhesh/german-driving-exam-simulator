import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bayStep, places, reviewRows } from '../src/rules/examReview.ts';
import route from '../src/maps/data/exam-route.json' with { type: 'json' };
const exam = { results: route.map(({ road }) => ({ road, status: 'completed' })) };
test('all route sections and parking have bilingual labels', () => {
  const rows = reviewRows(exam, 'passed', {});
  assert.equal(rows.length, 18);
  for (const row of rows) assert.ok(places[row.road].every((name) => name.length > 8));
});
test('drive past, enter then abandon, and skip approach', () => {
  assert.equal(bayStep('pending', 1, 49, 181), 'missed');
  assert.equal(bayStep('inside', 1, 26, 183), 'missed');
  assert.equal(bayStep('pending', 2, 300, 180), 'missed');
});
test('only an assessed manoeuvre completes parking, with a stable outcome', () => {
  const phase = bayStep('pending', 1, 26, 190);
  assert.equal(phase, 'inside');
  assert.equal(bayStep(phase, 1, 35, 210, 'align'), 'inside');
  for (const outcome of ['review', 'passed', 'hit']) {
    const result = bayStep(phase, 1, 35, 210, outcome);
    assert.equal(result, outcome);
    assert.equal(bayStep(result, 2, 330, 180), outcome);
  }
});
test('observation failure costs five once, independently of road faults', () => {
  const rows = reviewRows(exam, 'review', {
    parking: { parking: 1 },
    'C-C2': { priority: 1, speed: 1 },
  });
  assert.equal(rows[1].points, 5);
  assert.equal(rows.find((r) => r.road === 'C-C2').points, 10);
  assert.equal(reviewRows(exam, 'missed', {})[1].points, 5);
});
import { faultPlace } from '../src/rules/examReview.ts';
import network from '../data/fahrstadt/network.json' with { type: 'json' };
test('faults at a junction stay with the correct landmark after the road changes', () => {
  assert.equal(faultPlace('circle', 1781, 180, network.roads, 'H-I'), 'G-H');
  assert.equal(faultPlace('circle', 1381, 180, network.roads, 'F-G'), 'E-F');
  assert.equal(faultPlace('priority', 782, 180, network.roads, 'C2-D'), 'C-C2');
});
