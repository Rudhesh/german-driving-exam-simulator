// Eastern T-junction. The learner travels east and traffic arrives from the south.
export const lessonStart = { x: 29, y: 0.62, z: -106.25 };
export type Phase = 'idle' | 'approach' | 'yield' | 'clear' | 'early' | 'passed';
export type Lesson = { phase: Phase; seconds: number };
export function initialLesson(): Lesson {
  return { phase: 'idle', seconds: 0 };
}
export const crossX = 57.75;
export function crossZ(seconds: number) {
  return -87 - 5 * seconds;
}

export function advanceLesson(
  state: Lesson,
  x: number,
  z: number,
  east: number,
  dt: number,
): Lesson {
  const inLane = Math.abs(z + 108) < 4.5;
  const near = inLane && x >= 26 && x < 52.5;
  const { phase, seconds } = state;
  if (phase === 'passed') {
    // Keep the result while the learner waits at the edge, even after a long stop.
    return !inLane || x < 25 || (x >= 52.5 && seconds > 12)
      ? initialLesson()
      : { phase, seconds: seconds + dt };
  }
  if (!inLane || x < 25 || x > 60.5) return initialLesson();
  if (phase === 'early') return state;
  if (phase === 'idle' || phase === 'approach') {
    if (!near || east < 0.8) return initialLesson();
    if (x < 36) return { phase: 'approach', seconds: 0 };
  }
  // Evaluate the front bumper against the west edge of the crossing.
  const entered =
    x + 2 * Math.max(0, east) + 0.86 * Math.sqrt(Math.max(0, 1 - east * east)) >= 52.5;
  const time = seconds + dt;
  const clear = crossZ(time) + 2 <= -111.5;
  if (entered) return { phase: clear ? 'passed' : 'early', seconds: time };
  return { phase: clear ? 'clear' : 'yield', seconds: time };
}
