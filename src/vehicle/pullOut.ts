export const roadX = -56;
export const bay = { x: roadX + 4.9, y: 0.62, z: -101 };
export const laneX = roadX + 1.75;
export const pullHints = {
  idle: '',
  parked: 'Check the mirrors. Signal left with Q.',
  wait: 'Wait for the blue car behind you.',
  alongside: 'Keep waiting. The car is alongside.',
  ready: 'Check your left blind spot. Merge when clear.',
  merging: 'Steer gently left, then straighten with D.',
  aligned: 'Hold the right lane and continue forward.',
  passed: 'Safe merge. Cancel the indicator with Q.',
  unsafe: 'You pulled out before the blue car cleared.',
  missing: 'Signal left before moving and keep it on during the merge.',
  lane: 'Stay on the right of the centre line.',
  kerb: 'Move into the lane before the bay ends.',
  reverse: 'Start in Drive and move forward.',
};
export type PullPhase = keyof typeof pullHints;
export const pullFailed = (phase: PullPhase) =>
  ['unsafe', 'missing', 'lane', 'kerb', 'reverse'].includes(phase);
export function newPullOut(enabled = false) {
  return {
    phase: (enabled ? 'parked' : 'idle') as PullPhase,
    time: 0,
    signalTime: 0,
    straight: 0,
  };
}
export type PullState = ReturnType<typeof newPullOut>;
export const passingZ = (time: number) => -82 - 6 * time;
export function updatePull(
  s: PullState,
  x: number,
  z: number,
  east: number,
  north: number,
  left: boolean,
  speed: number,
  dt: number,
) {
  if (s.phase === 'idle' || pullFailed(s.phase)) return;
  if (s.time > 0 || left) s.time += dt;
  if (s.phase === 'passed') {
    if (z < -122 || z > bay.z) s.phase = 'idle';
    return;
  }
  const moving = speed > 0.25 || Math.abs(z - bay.z) > 0.25 || Math.abs(x - bay.x) > 0.15;
  s.signalTime = left ? s.signalTime + dt : 0;
  if (z > bay.z + 0.25) {
    s.phase = 'reverse';
    return;
  }
  if (moving && s.signalTime < 0.5) {
    s.phase = 'missing';
    return;
  }
  if (s.time === 0) {
    s.phase = 'parked';
    return;
  }
  // Two 4 m cars plus a 3 m buffer between the nearest bumpers.
  const gap = z - passingZ(s.time);
  if (gap < 7) {
    s.phase = moving ? 'unsafe' : !left ? 'parked' : gap < -4 ? 'wait' : 'alongside';
    return;
  }
  if (!moving) {
    s.phase = left ? 'ready' : 'parked';
    return;
  }
  // Project the car footprint onto the street width as the wheels turn.
  const halfWidth = 2 * Math.abs(east) + 0.86 * Math.abs(north);
  if (x - halfWidth < roadX || north < 0.5) {
    s.phase = 'lane';
    return;
  }
  if (
    x + halfWidth > roadX + 6.32 ||
    (z < -112 && x + halfWidth > roadX + 3.5) ||
    z < -120
  ) {
    s.phase = 'kerb';
    return;
  }
  const centred = Math.abs(x - laneX) <= 0.62 && north > 0.98 && Math.abs(east) < 0.16;
  s.straight = centred ? s.straight + speed * dt : 0;
  s.phase = s.straight >= 2 ? 'passed' : centred ? 'aligned' : 'merging';
}
