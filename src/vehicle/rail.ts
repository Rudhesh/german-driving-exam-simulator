export const railZ = -32;
export const stopDistance = 7;
export const railSpawn = { x: 1.75, y: 0.62, z: railZ + 27 };
export const railHints = {
  idle: '',
  approach: 'Slow down. Watch the signals.',
  amber: 'Brake before the white line.',
  red: 'Stop before the white line.',
  waiting: 'Hold here. Wait for the train.',
  train: 'Train crossing. Keep waiting.',
  opening: 'Wait for both barriers to open.',
  clear: 'Check both ways. Cross if clear.',
  crossing: 'Keep moving across the tracks.',
  stopped: 'Stopped on the tracks. Clear the crossing.',
  early: 'Crossed the line too soon. Press B to retry.',
  passed: 'Crossing cleared safely.',
  review: 'Avoid stopping on the tracks. B to retry.',
};
export type RailPhase = keyof typeof railHints;
export function newRail() {
  return {
    phase: 'idle' as RailPhase,
    side: 1,
    time: 0,
    waiting: 0,
    onTrack: 0,
    interrupted: false,
  };
}
export type RailState = ReturnType<typeof newRail>;

// The animation and exercise share the fixed-step simulation clock.
export function railMotion(time: number) {
  const closing = Math.max(0, Math.min(1, (time - 2.5) / 2.5, (13 - time) / 2.5));
  const smooth = closing * closing * (3 - 2 * closing);
  return {
    angle: 1.53 * (1 - smooth),
    trainX: (time - 7.7) * 16,
    amber: time > 0 && time < 2,
    red: time >= 2 && time < 13,
  };
}

export function tickRail(s: RailState, z: number, speed: number, dt: number) {
  const delta = z - railZ;
  if (s.phase === 'early') return;
  if (Math.abs(delta) > 30) {
    if (s.phase !== 'idle') Object.assign(s, newRail());
    return;
  }
  if (s.phase === 'idle') {
    s.side = Math.sign(delta) || 1;
    s.phase = 'approach';
  }
  const remaining = delta * s.side;
  if (s.phase === 'passed' || s.phase === 'review') {
    return;
  }
  if (s.time === 0 && remaining > 24) return;
  s.time = Math.min(13, s.time + dt);
  // The car is four metres long. Evaluate the leading end before the line
  // and wait for the trailing end to leave the crossing before giving feedback.
  if (s.time < 13) {
    if (remaining < stopDistance + 2) {
      s.phase = 'early';
      return;
    }
    s.waiting = speed < 0.15 ? s.waiting + dt : 0;
    s.phase =
      s.time < 2
        ? 'amber'
        : s.time >= 10.5
          ? 'opening'
          : s.time >= 6
            ? 'train'
            : s.waiting >= 0.35
              ? 'waiting'
              : 'red';
    return;
  }
  if (remaining <= -stopDistance - 2) {
    s.phase = s.interrupted ? 'review' : 'passed';
    return;
  }
  if (remaining >= stopDistance + 2) {
    s.phase = 'clear';
    return;
  }
  s.onTrack = Math.abs(remaining) < 3.5 && speed < 0.15 ? s.onTrack + dt : 0;
  if (s.onTrack > 0.6) s.interrupted = true;
  s.phase = s.onTrack > 0.6 ? 'stopped' : 'crossing';
}
