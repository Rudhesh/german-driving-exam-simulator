import test from 'node:test';
import assert from 'node:assert/strict';
import { touchInput, touchPrompt } from '../src/vehicle/touch.ts';
test('steering and accelerator are held independently', () => {
  const held = new Set();
  const pad = touchInput(held);
  pad.press(1, 'Left');
  pad.press(2, 'Accelerate');
  assert.deepEqual([...held], ['TouchLeft', 'TouchAccelerate']);
  pad.release(2);
  assert.deepEqual([...held], ['TouchLeft']);
  pad.release(1);
  assert.equal(held.size, 0);
});
test('multiple fingers on a pedal require both releases', () => {
  const held = new Set();
  const pad = touchInput(held);
  pad.press(8, 'Brake');
  pad.press(10, 'Brake');
  pad.release(8);
  pad.release(8);
  assert.ok(held.has('TouchBrake'));
  pad.release(10);
  assert.equal(held.size, 0);
});
test('rotation and cancellation clear touch but preserve hardware input', () => {
  const held = new Set(['KeyW']);
  const pad = touchInput(held);
  pad.press(1, 'Right');
  pad.press(2, 'Accelerate');
  pad.clear();
  pad.release(1);
  assert.deepEqual([...held], ['KeyW']);
});
test('touch prompts replace keyboard-only advice in both languages', () => {
  const key = 'Stop, select R with G and back into the green space.';
  assert.match(touchPrompt(key, key, 'en'), /tap R/);
  assert.match(touchPrompt(key, '', 'de'), /R antippen/);
  assert.match(touchPrompt('', 'Neuer Versuch mit K.', 'de'), /Punkte/);
});
