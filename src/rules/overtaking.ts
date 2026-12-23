import type { Sample } from './redLight';
import type { CyclistSnapshot } from './cyclistFault';

export type VehiclePose = {
  x: number;
  z: number;
  yaw: number;
  speedMps: number;
  road: string;
};
export type SharedBike = CyclistSnapshot & {
  road: string;
  shared: boolean;
  junctionDistance: number;
};
export const passingFaults = {
  PASS_TRAFFIC: {
    severity: 'serious',
    en: 'Oncoming traffic was too close. Wait behind the cyclist until the road is clear.',
    de: 'Der Gegenverkehr war zu nah. Warte hinter dem Fahrrad, bis die Straße frei ist.',
  },
  PASS_JUNCTION: {
    severity: 'serious',
    en: 'Too little space before the junction. Stay behind the cyclist.',
    de: 'Zu wenig Platz vor der Kreuzung. Bleib hinter dem Fahrrad.',
  },
} as const;
export type PassFault = keyof typeof passingFaults;
export type PassState = 'idle' | 'following' | 'reported';
// Practice prediction on shared streets. Allow 6 m to clear the rider and one second to return.
export function passingStep(
  state: PassState,
  p: Sample,
  c: Sample,
  b: SharedBike,
  cars: Iterable<VehiclePose>,
): { state: PassState; fault?: PassFault } {
  const dt = c.seconds - p.seconds;
  const sin = Math.sin(b.yaw),
    cos = Math.cos(b.yaw);
  const ahead = (x: number, z: number) => -(x - c.x) * sin - (z - c.z) * cos;
  const side = (x: number, z: number) => (x - c.x) * cos - (z - c.z) * sin;
  const distance = ahead(b.x, b.z),
    offset = side(b.x, b.z);
  if (
    !b.shared ||
    p.reset !== c.reset ||
    dt <= 0 ||
    dt > 0.25 ||
    Math.hypot(c.x - p.x, c.z - p.z) > 15 ||
    Math.cos(c.yaw - b.yaw) < 0.85 ||
    distance > 35 ||
    distance < -5 ||
    Math.abs(offset) > 6
  )
    return { state: 'idle' };
  if (state === 'reported') return { state };
  if (state === 'idle' && distance > 3 && offset >= -1) state = 'following';
  const speed = (c.speedMps ?? 0) * Math.cos(c.yaw - b.yaw);
  if (
    state !== 'following' ||
    offset < 1.6 ||
    distance > 20 ||
    speed <= b.speedMps + 0.3 ||
    ahead(p.x, p.z) >= 0
  )
    return { state };
  const duration = (distance + 6) / (speed - b.speedMps) + 1;
  for (const car of cars) {
    if (car.road !== b.road || Math.cos(car.yaw - b.yaw) > -0.85) continue;
    const gap = ahead(car.x, car.z),
      lateral = side(car.x, car.z);
    if (
      gap > 0 &&
      gap < 4 + (speed + car.speedMps) * duration &&
      lateral < 1.8 &&
      lateral > -3
    )
      return { state: 'reported', fault: 'PASS_TRAFFIC' };
  }
  if (distance + b.junctionDistance < speed * duration + 5)
    return { state: 'reported', fault: 'PASS_JUNCTION' };
  return { state };
}
