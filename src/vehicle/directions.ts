export const directions = {
  straight: {
    id: '209-30',
    de: 'Geradeaus',
    en: 'Straight ahead only',
    x: 56,
    heading: 180,
  },
  left: { id: '209-10', de: 'Links', en: 'Turn left', x: 56, heading: 90 },
  right: { id: '209', de: 'Rechts', en: 'Turn right', x: -56, heading: -90 },
  closed: {
    id: '267',
    de: 'Verbot der Einfahrt',
    en: 'No entry on the right',
    x: -56,
    heading: 0,
  },
} as const;
export type Direction = keyof typeof directions;
export const shortcuts = Object.keys(directions) as Direction[];
export const junctionZ = -136;

// Local coordinates are forward along the approach and right across the road.
export function location(key: Direction, forward: number, right: number) {
  const spec = directions[key];
  const yaw = (-spec.heading * Math.PI) / 180;
  return {
    x: spec.x + right * Math.cos(yaw) - forward * Math.sin(yaw),
    z: junctionZ - right * Math.sin(yaw) - forward * Math.cos(yaw),
    yaw,
  };
}
export function board(key: Direction) {
  // 267 faces traffic entering the side street, not the through road.
  if (key === 'closed') return { x: -50.5, z: junctionZ + 4.25, yaw: -Math.PI / 2 + 0.3 };
  return location(key, -9, 4.25);
}
export function directionStart(key: Direction) {
  const { x, z, yaw } = location(key, -23, 1.75);
  return {
    position: { x, y: 0.62, z },
    rotation: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
  };
}
type Result = 'approach' | 'passed' | 'wrong' | 'blocked';
export type Attempt = { key: Direction; result: Result };
export function checkDirection(
  previous: Attempt | null,
  x: number,
  z: number,
  east: number,
  north: number,
  previousX: number,
): Attempt | null {
  const dz = z - junctionZ;
  const boundary = board('closed').x;
  if (previousX < boundary && x >= boundary && Math.abs(dz) <= 4.5)
    return { key: 'closed', result: 'blocked' };
  if (previous?.result === 'blocked') return previous;
  if (previous) {
    const { key } = previous;
    const dx = x - directions[key].x;
    const { yaw } = location(key, 0, 0);
    const forward = -dx * Math.sin(yaw) - dz * Math.cos(yaw);
    const across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    if (previous.result !== 'approach') {
      if (Math.hypot(dx, dz) < 20) return previous;
    } else if (forward >= 6 || Math.abs(across) >= 6) {
      const taken = forward >= 6 ? 'straight' : across > 0 ? 'right' : 'left';
      const ok = key === 'closed' ? taken === 'straight' : taken === key;
      return { key, result: ok ? 'passed' : 'wrong' };
    } else if (forward >= -27) return previous;
  }
  for (const key of shortcuts) {
    const dx = x - directions[key].x;
    const { yaw } = location(key, 0, 0);
    const distance = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (
      distance >= 5 &&
      distance <= 25 &&
      Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= 4.5 &&
      north * Math.cos(yaw) - east * Math.sin(yaw) > 0.8
    )
      return { key, result: 'approach' };
  }
  return null;
}
