import type { Sample } from './redLight';
export type PrioritySite = {
  junction: string;
  road: string;
  exit: string;
  direction: number;
  x: number;
  z: number;
  points: [number, number][];
};
export const priorityMessage = {
  check: {
    en: 'Unmarked junction. Check for traffic from the right.',
    de: 'Unbeschilderte Einmündung. Achte auf Verkehr von rechts.',
  },
  wait: {
    en: 'Give way to the car approaching from the right.',
    de: 'Lass das Auto von rechts zuerst fahren.',
  },
  clear: {
    en: 'The car has passed. Check again before proceeding.',
    de: 'Das Auto ist durch. Prüfe vor dem Weiterfahren erneut den Verkehr.',
  },
  fault: {
    en: 'You cut off traffic from the right. Slow down earlier and give way.',
    de: 'Du hast die Vorfahrt von rechts missachtet. Bremse früher und gewähre Vorfahrt.',
  },
};
export const initialPriority = () => ({
  active: false,
  reported: false,
  encountered: false,
  previous: Infinity,
});
export type PriorityState = ReturnType<typeof initialPriority>;
export type PriorityCue = 'check' | 'wait' | 'clear';
export function priorityStep(
  s: PriorityState,
  site: PrioritySite,
  car: { x: number; z: number; speed: number },
  player: Sample,
): { cue: PriorityCue | null; fault: boolean } {
  const dir = site.direction;
  const facing = -Math.sin(player.yaw) * dir;
  const distance = (site.x - player.x) * dir;
  const front = distance - 1.96 * facing;
  const onApproach =
    Math.abs(player.z - site.z) < 2.8 && facing > 0.8 && distance > 0 && distance < 50;
  if (!onApproach) {
    s.previous = Infinity;
    return { cue: null, fault: false };
  }
  const moving = Number.isFinite(s.previous) && front < s.previous - 0.0001;
  if (distance <= 39 && moving) s.active = true;
  // Project the joining vehicle onto the side street and then the exit.
  // The time buffer and entry edge are practice thresholds, not legal distances.
  const side = (car.z - site.z) * dir,
    exit = (car.x - site.x) * dir;
  const conflict =
    s.active &&
    exit < 5.5 &&
    side >= 0 &&
    (side < 6 || (car.speed > 0.25 && (side - 3) / car.speed < 2.5));
  if (conflict) s.encountered = true;
  const fault = conflict && moving && s.previous > 2.75 && front <= 2.75 && !s.reported;
  if (fault) s.reported = true;
  s.previous = front;
  const cue =
    s.reported || front < 0
      ? null
      : conflict
        ? 'wait'
        : s.encountered && exit >= 5.5
          ? 'clear'
          : 'check';
  return { cue, fault };
}
