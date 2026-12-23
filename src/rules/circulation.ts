export type Circle = {
  id: string;
  x: number;
  z: number;
  radius: number;
  edge: number;
  count: number;
  speed: number;
};
export type Position = { x: number; z: number };
const tau = 2 * Math.PI;
export function circlePose(r: Circle, angle: number) {
  return {
    x: r.x + r.radius * Math.cos(angle),
    z: r.z + r.radius * Math.sin(angle),
    yaw: -angle,
  };
}
// In the X/Z ground plane traffic runs towards decreasing angles.
export function occupiesEntry(r: Circle, entry: Position, car: Position) {
  if (Math.abs(Math.hypot(car.x - r.x, car.z - r.z) - r.radius) > 1.65) return false;
  const a = Math.atan2(entry.z - r.z, entry.x - r.x);
  const b = Math.atan2(car.z - r.z, car.x - r.x);
  const arc = ((b - a + tau) % tau) * r.radius;
  return arc < r.speed * 2.35 + 2 || tau * r.radius - arc < 4.2;
}
export const circleMessages = {
  wait: {
    en: 'Give way to traffic already in the roundabout.',
    de: 'Lass den Verkehr im Kreisverkehr zuerst fahren.',
  },
  clear: {
    en: 'Check left again and enter when clear.',
    de: 'Prüfe noch einmal links und fahre bei freier Einfahrt ein.',
  },
  fault: {
    en: 'You entered too close to circulating traffic. Wait for a larger gap.',
    de: 'Du bist zu knapp eingefahren. Warte auf eine größere Lücke.',
  },
};
export type CircleCue = 'wait' | 'clear';
export function entryStep(
  r: Circle,
  p: Position & { yaw: number },
  cars: Position[],
  previous: number,
) {
  const dx = p.x - r.x,
    dz = p.z - r.z,
    d = Math.hypot(dx, dz);
  const facing = (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / Math.max(0.01, d);
  const front = d - 1.96 * facing - r.edge;
  const approaching = facing > 0.65 && front < 27 && front >= -1;
  const wait = approaching && cars.some((c) => occupiesEntry(r, p, c));
  const cue: CircleCue | null =
    approaching && front >= 0 ? (wait ? 'wait' : 'clear') : null;
  return { front, cue, fault: wait && previous > 0 && previous < 2 && front <= 0 };
}
