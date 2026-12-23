export function engineMix(kmh: number, reverse: boolean, braking: boolean) {
  const speed = Math.min(1, Math.max(0, kmh / 60));
  const load = braking ? 0.52 : 1;
  return {
    frequency: 38 + speed * (reverse ? 130 : 82),
    engine: (0.065 + 0.09 * speed) * load,
    road: 0.34 * speed,
    whine: reverse ? 0.035 * Math.min(1, speed * 10) : 0,
  };
}
export function mirrorSides(look: string | null) {
  if (look === 'rear') return [0];
  if (look === 'left') return [-1];
  if (look === 'right') return [1];
  return [-1, 0, 1];
}

// Simulate upshifts in the automatic learner car without changing vehicle physics.
export function driveMix(
  speed: number,
  reverse: boolean,
  throttle: boolean,
  braking: boolean,
) {
  const kmh = Math.max(0, speed);
  const gear = reverse ? 0 : [18, 36, 60, 90].filter((at) => kmh >= at).length;
  const load = throttle && !braking;
  const rpm = Math.min(
    4900,
    Math.max(850, kmh * (reverse ? 130 : [150, 93, 61, 44, 32][gear]) + (load ? 330 : 0)),
  );
  return {
    gear,
    rpm,
    pitch: rpm / 1800,
    load,
    wind: Math.min(1, (kmh / 115) ** 2),
    tyres: Math.min(1, kmh / 75),
  };
}
export function passMix(dx: number, dz: number, yaw: number, speed: number) {
  const distance = Math.hypot(dx, dz);
  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  return {
    pan: Math.max(-1, Math.min(1, (side / Math.max(2, distance)) * 1.3)),
    level: Math.max(0, 1 - distance / 36) ** 2 * Math.min(1, Math.max(0, speed) / 9),
  };
}
