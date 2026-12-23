export const leftSpawn = { x: 1.55, y: 0.62, z: -125.25 };
export const turnZ = -136;
export const turnHints = {
  idle: '',
  signal: 'Press Q to signal left before the junction.',
  approach: 'Approach slowly. Stay near the centre line.',
  giveWay: 'Let both oncoming cars pass.',
  second: 'Wait for the orange car too.',
  clear: 'Check again, then turn left into the right lane.',
  turning: 'Finish in the right lane of the side street.',
  passed: 'Correct left turn. Cancel the indicator.',
  missing: 'Signal left earlier and keep it on during the turn.',
  wide: 'Position closer to the centre line before turning.',
  encroach: 'Stay on your side of the centre line.',
  early: 'You crossed into oncoming traffic.',
  cut: 'You started turning too far before the junction.',
  wrongExit: 'Take the left exit at the crossroads.',
  wrongLane: 'Finish in the right lane, facing west.',
};
export type TurnPhase = keyof typeof turnHints;
export const failedTurn = (phase: TurnPhase) =>
  ['missing', 'wide', 'encroach', 'early', 'cut', 'wrongExit', 'wrongLane'].includes(
    phase,
  );
export function newTurn(active = false) {
  return { phase: (active ? 'signal' : 'idle') as TurnPhase, time: 0, signalled: 0 };
}
export type Turn = ReturnType<typeof newTurn>;
export const carZ = (seconds: number, index: number) =>
  turnZ - 18 - 17 * index + 6 * seconds;
export function updateTurn(
  s: Turn,
  x: number,
  z: number,
  east: number,
  left: boolean,
  dt: number,
) {
  if (s.phase === 'idle' || failedTurn(s.phase)) return;
  const distance = z - turnZ;
  if (s.phase === 'passed') {
    if (x < -25 || Math.abs(distance) > 6) s.phase = 'idle';
    return;
  }
  if (distance > 27) {
    s.phase = 'idle';
    return;
  }
  s.signalled = left ? s.signalled + dt : 0;
  if (distance <= 10 || s.time > 0) s.time += dt;
  // The last car must clear the full width of the side street, including its rear.
  const clear = carZ(s.time, 1) - 2 > turnZ + 3.5;
  const leftEdge =
    x - 2 * Math.abs(east) - 0.86 * Math.sqrt(Math.max(0, 1 - east * east));
  if (distance < -5 || x > 4.5) {
    s.phase = 'wrongExit';
    return;
  }
  if (distance <= 8 && s.signalled < 0.5) {
    s.phase = 'missing';
    return;
  }
  if (s.phase !== 'turning') {
    if (distance > 8) {
      s.phase = left ? 'approach' : 'signal';
      if (leftEdge < 0) s.phase = 'encroach';
      return;
    }
    if (x > 2.05) {
      s.phase = 'wide';
      return;
    }
    if (leftEdge < 0) {
      if (distance > 6) {
        s.phase = 'encroach';
        return;
      }
      if (!clear) {
        s.phase = 'early';
        return;
      }
      if (distance > 4.7) {
        s.phase = 'cut';
        return;
      }
      s.phase = 'turning';
    } else {
      s.phase = clear ? 'clear' : carZ(s.time, 0) > turnZ + 3.5 ? 'second' : 'giveWay';
    }
  }
  if (x <= -8) {
    s.phase =
      east < -0.85 && distance <= -0.8 && distance >= -2.85 ? 'passed' : 'wrongLane';
  }
}
