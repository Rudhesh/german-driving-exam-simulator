import test from 'node:test';
import assert from 'node:assert/strict';
import { instruction } from '../src/vehicle/instructor.ts';
const base = {
  parking: { mode: null, phase: 'start' },
  phase: 'idle',
  turn: 'idle',
  rail: 'idle',
  stage: 'idle',
  pull: 'idle',
  direction: null,
};
const prompt = (changes, over = false) => instruction({ ...base, ...changes }, over);
test('free drive and speeding', () => {
  assert.equal(prompt({}), '');
  assert.match(prompt({}, true), /Tempo reduzieren/);
});
test('immediate hazards take priority over speed prompts', () => {
  for (const [changes, pattern] of [
    [{ rail: 'red' }, /Haltlinie/],
    [{ turn: 'second' }, /orange/],
    [{ pull: 'alongside' }, /warten/],
    [{ stage: 'yield' }, /durchlassen/],
    [{ phase: 'yield' }, /rechts/],
    [{ parking: { phase: 'hit', mode: null } }, /Kontakt/],
  ])
    assert.match(prompt(changes, true), pattern);
});
test('direction results replace approach instructions', () => {
  const direction = { key: 'left', result: 'approach' };
  assert.match(prompt({ direction }), /links/);
  assert.match(prompt({ direction: { ...direction, result: 'passed' } }), /Gut gemacht/);
  assert.match(prompt({ direction: { key: 'closed', result: 'blocked' } }), /verboten/);
});
test('both parking modes coach alignment and stopping', () => {
  for (const mode of ['parallel', 'reverseBay']) {
    assert.match(prompt({ parking: { mode, phase: 'align' } }), /ausrichten/);
    assert.match(prompt({ parking: { mode, phase: 'brake' } }), /Bremsen/);
  }
});
test('pull-out changes from waiting to shoulder check', () => {
  assert.match(prompt({ pull: 'wait' }), /Warten/);
  assert.match(prompt({ pull: 'ready' }), /Schulterblick/);
});
