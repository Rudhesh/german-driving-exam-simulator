import test from 'node:test';
import assert from 'node:assert/strict';
import { translate } from '../src/i18n/messages.ts';
import { tips } from '../src/vehicle/parking.ts';
import { turnHints } from '../src/vehicle/leftTurn.ts';
import { pullHints } from '../src/vehicle/pullOut.ts';
import { railHints } from '../src/vehicle/rail.ts';
import { hints } from '../src/vehicle/circle.ts';
import { instruction } from '../src/vehicle/instructor.ts';
test('all non-empty practice hints have a German version', () => {
  for (const group of [tips, turnHints, pullHints, railHints, hints])
    for (const phrase of Object.values(group)) {
      if (phrase) assert.notEqual(translate('de', phrase), phrase);
    }
});
test('German observation feedback preserves the original keys and can be switched back', () => {
  const message = 'Observation · Missed I U · Recheck N';
  assert.equal(
    translate('de', message),
    'Verkehrsbeobachtung · Fehlt: I U · Erneut prüfen: N',
  );
  assert.equal(translate('en', message), message);
});
test('speeding retains the recorded speed and zone', () => {
  assert.equal(translate('de', '41 km/h in a 30 zone'), '41 km/h bei erlaubten 30 km/h');
});
test('English instructor covers all lesson phases', () => {
  const base = {
    parking: { phase: 'start', mode: null },
    phase: 'idle',
    turn: 'idle',
    rail: 'idle',
    stage: 'idle',
    pull: 'idle',
    direction: null,
  };
  for (const [field, group] of Object.entries({
    parking: tips,
    turn: turnHints,
    pull: pullHints,
    rail: railHints,
    stage: hints,
    phase: { approach: 1, yield: 1, early: 1, clear: 1, passed: 1 },
  })) {
    for (const phase of Object.keys(group)) {
      if (phase === 'idle') continue;
      const cue = instruction(
        { ...base, [field]: field === 'parking' ? { phase, mode: 'parallel' } : phase },
        false,
      );
      assert.notEqual(translate('en', cue), cue);
    }
  }
});
