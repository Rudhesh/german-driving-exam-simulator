export const spaces = {
  parallel: {
    x: 68,
    z: -151.5,
    width: 3,
    length: 7,
    yaw: 0,
    start: { x: 65, y: 0.62, z: -159.5 },
    key: 'P',
  },
  reverseBay: {
    x: 79,
    z: -160,
    width: 3.6,
    length: 6,
    yaw: Math.PI / 2,
    start: { x: 73, y: 0.62, z: -167 },
    key: 'V',
  },
};
export type ParkingMode = keyof typeof spaces;
export const parkedCars = [
  { x: 68, z: -158.5, yaw: 0 },
  { x: 68, z: -144.5, yaw: 0 },
  { x: 79, z: -163.6, yaw: Math.PI / 2 },
  { x: 79, z: -156.4, yaw: Math.PI / 2 },
];
export const tips = {
  start: 'Stop, select R with G and back into the green space.',
  guide: 'Reverse slowly. Use A and D to steer.',
  backIn: 'Reverse into the space before stopping.',
  adjust: 'Check the lines and adjust your position.',
  align: 'Straighten the car inside the lines.',
  brake: 'Brake and hold still.',
  passed: 'Parked inside the lines.',
  hit: 'Contact with a parked car.',
};
export type ParkingFeedback = {
  mode: ParkingMode | null;
  phase: keyof typeof tips;
  distance: number;
  angle: number;
};
export function newParking(mode: ParkingMode | null = null) {
  return {
    mode,
    hold: 0,
    reversed: 0,
    phase: 'start' as keyof typeof tips,
    distance: 0,
    angle: 0,
  };
}

// Four separating axes for a rotating learner car and axis-aligned parked cars.
export function contact(x: number, z: number, yaw: number) {
  if (x < 61 || z < -171 || z > -139) return false;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const C = Math.abs(c),
    S = Math.abs(s);
  return parkedCars.some((p) => {
    const dx = x - p.x,
      dz = z - p.z;
    const w = p.yaw ? 2 : 0.94,
      l = p.yaw ? 0.94 : 2;
    return (
      Math.abs(dx) <= w + 0.94 * C + 2 * S &&
      Math.abs(dz) <= l + 2 * C + 0.94 * S &&
      Math.abs(dx * c - dz * s) <= 0.94 + w * C + l * S &&
      Math.abs(dx * s + dz * c) <= 2 + w * S + l * C
    );
  });
}
export function tickParking(
  p: ReturnType<typeof newParking>,
  x: number,
  z: number,
  yaw: number,
  speed: number,
  reverse: boolean,
  dt: number,
) {
  if (p.phase === 'hit') return;
  if (contact(x, z, yaw)) {
    p.phase = 'hit';
    return;
  }
  if (!p.mode) return;
  if (x < 60) {
    Object.assign(p, newParking());
    return;
  }
  const goal = spaces[p.mode];
  updateBay(p, goal, x, z, yaw, speed, reverse, dt);
}

export function updateBay(
  p: ReturnType<typeof newParking>,
  goal: { x: number; z: number; yaw: number; width: number; length: number },
  x: number,
  z: number,
  yaw: number,
  speed: number,
  reverse: boolean,
  dt: number,
) {
  const dx = Math.abs(x - goal.x),
    dz = Math.abs(z - goal.z);
  const across = Math.abs(
      (x - goal.x) * Math.cos(goal.yaw) - (z - goal.z) * Math.sin(goal.yaw),
    ),
    along = Math.abs(
      (x - goal.x) * Math.sin(goal.yaw) + (z - goal.z) * Math.cos(goal.yaw),
    );
  const angle = Math.acos(Math.cos(yaw - goal.yaw));
  const s = Math.abs(Math.sin(angle)),
    c = Math.abs(Math.cos(angle));
  const inside =
    across + 0.94 * c + 2 * s <= goal.width / 2 &&
    along + 2 * c + 0.94 * s <= goal.length / 2;
  p.distance = Math.round(Math.hypot(dx, dz) * 10) / 10;
  p.angle = Math.round((angle * 180) / Math.PI);
  // Require a reverse approach near this bay, but allow a forward correction.
  if (p.distance > 5) p.reversed = 0;
  if (reverse && speed > 0.1 && p.distance <= 4 && angle < Math.PI / 3)
    p.reversed += speed * dt;
  const aligned = angle <= Math.PI / 24;
  const eligible = inside && aligned && p.reversed >= 1;
  p.hold = eligible && speed < 0.08 ? p.hold + dt : 0;
  p.phase =
    p.hold >= 0.75
      ? 'passed'
      : eligible
        ? 'brake'
        : inside && p.reversed < 1
          ? 'backIn'
          : p.reversed < 1 && !reverse
            ? 'start'
            : p.distance > 2
              ? 'guide'
              : !aligned
                ? 'align'
                : 'adjust';
}
