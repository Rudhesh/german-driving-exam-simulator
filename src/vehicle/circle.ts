export const centre = -188;
export const arms = [0, Math.PI / 2, -Math.PI / 2];
export const circleSpawn = { x: 4.5, y: 0.62, z: centre + 32 };
export const hints = {
  idle: '',
  approach: 'Slow down. Check left.',
  yield: 'Give way to the blue car.',
  ready: 'Check left. Enter without signalling.',
  inside: 'Follow the arrows. Signal right before exiting.',
  early: 'Traffic had priority. Press K to retry.',
  entrySignal: 'No signal on entry. Press K to retry.',
  wrong: 'Wrong direction. Press K to retry.',
  missed: 'Check your exit signal. Press K to retry.',
  passed: 'Correct exit. Cancel your signal.',
};
export type Stage = keyof typeof hints;
export function paused(stage: Stage) {
  return ['early', 'wrong', 'entrySignal'].includes(stage);
}
export function startCircle() {
  return {
    stage: 'idle' as Stage,
    arm: 0,
    angle: 0,
    travel: 0,
    seconds: 0,
    signalTime: 0,
    signalAngle: null as number | null,
    peak: 0,
  };
}
type State = ReturnType<typeof startCircle>;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export function trafficPose(s: State) {
  if (s.stage !== 'yield' && s.stage !== 'ready' && s.stage !== 'inside') return null;
  const offset = -1.65 + s.seconds * 0.45;
  // Blend the orbit into the outgoing lane with a tangent quadratic curve.
  const turn = s.arm === Math.PI / 2 ? Math.PI : Math.PI / 2;
  const exit = s.arm + turn;
  const distance = (offset - turn + 0.65) * 11.5;
  if (distance > 0) {
    if (distance > 39) return null;
    const t = Math.min(1, distance / 11);
    const u = 1 - t;
    const a = 11.5 * Math.cos(0.65),
      b = -11.5 * Math.sin(0.65);
    const mid = a + (-1.75 - b) * Math.tan(0.65);
    const radial = u * u * a + 2 * u * t * mid + t * t * 18 + Math.max(0, distance - 11);
    const lateral = u * u * b - (1 - u * u) * 1.75;
    const dr = u * (mid - a) + t * (18 - mid),
      dl = u * (-1.75 - b);
    return {
      x: Math.sin(exit) * radial + Math.cos(exit) * lateral,
      z: centre + Math.cos(exit) * radial - Math.sin(exit) * lateral,
      yaw: exit + Math.atan2(dl, dr) + Math.PI,
    };
  }
  const a = s.arm + offset;
  return { x: 11.5 * Math.sin(a), z: centre + 11.5 * Math.cos(a), yaw: a - Math.PI / 2 };
}

// Bearing starts at the southern arm and increases counterclockwise in world space.
export function updateCircle(
  s: State,
  x: number,
  z: number,
  signal: string | null,
  dt: number,
) {
  const dz = z - centre,
    r = Math.hypot(x, dz);
  const angle = Math.atan2(x, dz);
  if (paused(s.stage)) return;
  if (r > 34) {
    Object.assign(s, startCircle());
    return;
  }
  if (s.stage === 'passed' || s.stage === 'missed') return;
  if (s.stage === 'idle') {
    s.arm = arms.reduce((a, b) =>
      Math.abs(wrap(angle - b)) < Math.abs(wrap(angle - a)) ? b : a,
    );
    s.stage = 'approach';
  }
  if (s.stage === 'approach') {
    if (r > 27) return;
    s.stage = 'yield';
  }
  s.seconds += dt;
  if (s.stage === 'yield' && s.seconds >= 5.1) s.stage = 'ready';
  if (s.stage === 'yield' || s.stage === 'ready') {
    if (r > 16.9) return;
    s.stage = s.stage === 'yield' ? 'early' : signal ? 'entrySignal' : 'inside';
    s.angle = angle;
    return;
  }
  s.travel += wrap(angle - s.angle);
  s.angle = angle;
  s.peak = Math.max(s.peak, s.travel);
  if (s.travel < s.peak - 0.32) {
    s.stage = 'wrong';
    return;
  }
  // Count signal time only while still on the ring, before the exit crossing.
  if (signal !== 'right') {
    s.signalTime = 0;
    s.signalAngle = null;
  } else if (r <= 15.2) {
    s.signalTime += dt;
    s.signalAngle ??= angle;
  }
  // Reject an indicator carried past an earlier exit.
  if (
    s.signalAngle !== null &&
    arms.some(
      (a) =>
        wrap(s.signalAngle! - a) < 0 && wrap(angle - a) > 0.08 && wrap(angle - a) < 0.4,
    )
  )
    s.signalTime = -Infinity;
  if (r > 17 && s.travel > 0.85) s.stage = s.signalTime >= 0.25 ? 'passed' : 'missed';
  else if (r > 19 && s.travel <= 0.85) s.stage = 'wrong';
}
