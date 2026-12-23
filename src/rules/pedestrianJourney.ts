import type { WalkTiming } from './pedestrians';
export type Journey = { distance: number; released: boolean; done: boolean };
export const newJourney = (): Journey => ({ distance: 0, released: false, done: false });
export function journeyStep(
  state: Journey,
  dt: number,
  speed: number,
  wait: number,
  end: number,
  length: number,
  seconds: number,
  near: boolean,
  timing?: WalkTiming,
): Journey {
  if (state.done) return state;
  const elapsed = timing
    ? (((seconds - timing.redStart) % timing.period) + timing.period) % timing.period
    : 0;
  const allowed = timing
    ? elapsed >= 0.25 && elapsed + length / speed + 0.25 <= timing.redDuration
    : near;
  const released = state.released || (state.distance >= wait - 0.001 && allowed);
  const distance = Math.min(
    released ? end : wait,
    state.distance + Math.max(0, dt) * speed,
  );
  return { distance, released, done: distance >= end };
}

// Waiting at a red pedestrian light and walking along a pavement do not occupy a lane.
export function occupiesCrossing(status: { waiting: boolean; crossing: boolean }) {
  return status.waiting || status.crossing;
}

type Position = { x: number; z: number };
export function shouldRelease(
  range: number,
  trigger: number,
  kerb: Position,
  cars: Iterable<Position>,
) {
  if (range <= trigger) return true;
  for (const car of cars)
    if (Math.hypot(car.x - kerb.x, car.z - kerb.z) < 16) return true;
  return false;
}
