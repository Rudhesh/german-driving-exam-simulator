import type { Camera, Object3D } from 'three';

export const views = ['Driver', 'Chase', 'Top-down'] as const;
export type View = (typeof views)[number];

export function heading(chassis: Object3D) {
  const { x, y, z, w } = chassis.quaternion;
  return Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x));
}

// Read the interpolated chassis, keeping the horizon level over suspension movement.
export function follow(
  camera: Camera,
  chassis: Object3D,
  view: View,
  portrait: boolean,
  goal?: { x: number; z: number },
) {
  const yaw = heading(chassis);
  const position = camera.position;
  if (view === 'Driver') {
    // Left-hand driving position. The chassis origin is about 0.61 m above the road.
    position.set(-0.37, 0.64, -0.13);
    camera.rotation.set(-0.065, yaw, 0, 'YXZ');
  } else if (view === 'Chase') {
    position.set(0, 1.94, portrait ? 7.6 : 7.1);
    camera.rotation.set(portrait ? -0.215 : -0.166, yaw, 0, 'YXZ');
  } else {
    if (goal) position.set(0, portrait ? 25 : 26, 2.8);
    else position.set(0, portrait ? 19 : 15, -1.6);
    camera.rotation.set(-Math.PI / 2, yaw, 0, 'YXZ');
  }
  position.applyQuaternion(chassis.quaternion).add(chassis.position);
  if (view === 'Top-down' && goal) {
    // Share the frame between car and target without rotating the HUD.
    position.x += (goal.x - chassis.position.x) * 0.45;
    position.z += (goal.z - chassis.position.z) * 0.45;
  }
}
