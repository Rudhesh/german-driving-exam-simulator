import { vi } from 'vitest';
vi.mock('../vehicle/signals', () => ({ cancelSignal: vi.fn() }));
import { beforeAll, expect, test } from 'vitest';
import R from '@dimforge/rapier3d-compat';
import { attachVehicle, drive, step, type DriveState } from '../vehicle/dynamics';
import type { DriverInput } from '../vehicle/controls';
beforeAll(async () => {
  await R.init();
});
function run(x: number, key: string, reverse = false) {
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = step;
  world.createCollider(R.ColliderDesc.cuboid(5000, 1, 5000).setTranslation(0, -1, 0));
  const position = { x, y: 0.62, z: 0 },
    rotation = { x: 0, y: 0, z: 0, w: 1 };
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(x, 0.62, 0)
      .setLinearDamping(0.022)
      .setAngularDamping(1.8),
  );
  world.createCollider(R.ColliderDesc.cuboid(0.86, 0.29, 1.96).setMass(1200), body);
  const car = attachVehicle(world, body);
  const input: DriverInput = {
    held: new Set([key]),
    reset: false,
    inactive: false,
    shift: null,
    practice: false,
  };
  const state: DriveState = { gear: reverse ? 'R' : 'D', steering: 0, braking: false };
  const speeds = [];
  for (let i = 1; i <= 1800; i++) {
    if (i === 1501) input.held.add('TouchBrake');
    drive(car, state, input, () => {}, R.QueryFilterFlags.EXCLUDE_DYNAMIC, {
      position,
      rotation,
    });
    world.step();
    if (i % 60 === 0) speeds.push(Math.round(-body.linvel().z * 3.6));
  }
  world.free();
  return speeds;
}
test('town driving has consistent acceleration across the old parking boundary', () => {
  const speeds = run(0, 'KeyW');
  expect(run(1200, 'TouchAccelerate')).toEqual(speeds);
  expect(speeds[4]).toBeGreaterThan(45);
  expect(speeds[14]).toBeGreaterThan(95);
  expect(speeds[24]).toBeLessThan(146);
  expect(Math.abs(speeds[29])).toBeLessThan(2);
});
test('reverse remains limited', () => {
  expect(run(100, 'ArrowUp', true)[5]).toBe(-16);
});
