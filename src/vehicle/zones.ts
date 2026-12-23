// Distance along the practice strip, measured from spawn towards negative Z.
export const zones = [
  { start: 0, limit: 50 },
  { start: 65, limit: 30 },
  { start: 150, limit: 50 },
];

export function limitAt(distance: number) {
  let limit = zones[0].limit;
  for (const zone of zones) {
    if (distance < zone.start) break;
    limit = zone.limit;
  }
  return limit;
}
