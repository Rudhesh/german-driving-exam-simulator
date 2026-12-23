import { beginParking, parkingStep } from './parkingPractice';
import { vi, beforeAll, test, expect } from 'vitest';
vi.mock('../vehicle/signals', () => ({ cancelSignal: vi.fn() }));
import R from '@dimforge/rapier3d-compat';
import { attachVehicle, drive, step, type DriveState } from '../vehicle/dynamics';
import { parkingSpawn } from '../maps/parking';
import data from '../maps/data/parking.json';
import type { ParkingMode } from '../vehicle/parking';
beforeAll(async () => {
  await R.init();
});
function park(mode: ParkingMode, moves: [string, number][]) {
  const session = beginParking(mode);
  const history = { left: 0, right: 0, rear: 0, shoulderLeft: 0, shoulderRight: 0 };
  let framesElapsed = 0;
  const world = new R.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = step;
  world.createCollider(R.ColliderDesc.cuboid(200, 1, 400).setTranslation(0, -1, 0));
  const spawn = parkingSpawn(mode);
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic()
      .setTranslation(spawn.position.x, 0.62, spawn.position.z)
      .setRotation(spawn.rotation)
      .setLinearDamping(0.022)
      .setAngularDamping(1.8),
  );
  const hull = world.createCollider(
    R.ColliderDesc.cuboid(0.86, 0.29, 1.96).setMass(1200),
    body,
  );
  const parked = data.parked.map(([x, z, yaw]) =>
    world.createCollider(
      R.ColliderDesc.cuboid(0.94, 0.55, 2)
        .setTranslation(x, 0.6, z)
        .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }),
    ),
  );
  const car = attachVehicle(world, body);
  const state: DriveState = { gear: 'R', steering: 0, braking: false };
  for (const [keys, frames] of moves) {
    const input = {
      held: new Set([...keys].map((k) => 'Key' + k)),
      reset: false,
      inactive: false,
      shift: null,
      practice: false as const,
    };
    for (let i = 0; i < frames; i++) {
      drive(car, state, input, () => {}, R.QueryFilterFlags.EXCLUDE_DYNAMIC, spawn);
      world.step();
      const { x, z } = body.translation(),
        q = body.rotation(),
        v = body.linvel();
      const yaw = Math.atan2(
        2 * (q.w * q.y + q.x * q.z),
        1 - 2 * (q.y * q.y + q.x * q.x),
      );
      const result = parkingStep(
        session,
        { x, z, yaw, vx: v.x, vz: v.z, reverse: true },
        step,
        history,
        ++framesElapsed * 1000 * step,
      );
      if (result.fault) throw Error('Incorrect observation penalty');
      for (const obstacle of parked)
        world.contactPair(hull, obstacle, (m) => {
          if (m.numSolverContacts()) throw Error('Collision in ' + mode);
        });
    }
  }
  world.free();
  expect(session.done).toBe(true);
  expect(session.bay.phase).toBe('passed');
  expect(session.bay.angle).toBeLessThan(3);
  expect(session.bay.distance).toBeLessThan(0.5);
}
test('parallel manoeuvre fits between parked vehicles', () =>
  park('parallel', [
    ['WD', 175],
    ['WA', 185],
    ['S', 80],
  ]));
test('reverse bay fits with a 90 degree turn', () =>
  park('reverseBay', [
    ['WA', 333],
    ['W', 111],
    ['S', 80],
  ]));
test('stationary gear change is allowed, missed checks count once on movement', () => {
  const s = beginParking('parallel');
  const sample = { x: 40, z: 217, yaw: -Math.PI / 2, vx: 0, vz: 0, reverse: true };
  expect(parkingStep(s, sample, step, {}, 0).fault).toBe(false);
  sample.vx = -1;
  expect(
    parkingStep(
      s,
      sample,
      step,
      { left: 0, right: 0, rear: 0, shoulderLeft: 0, shoulderRight: 0 },
      4100,
    ).fault,
  ).toBe(true);
  expect(parkingStep(s, sample, step, {}, 4200).fault).toBe(false);
});
test('forward rolling in R does not satisfy the reversing requirement', () => {
  const s = beginParking('parallel');
  for (let i = 0; i < 180; i++)
    parkingStep(
      s,
      { x: 35, z: 221, yaw: -Math.PI / 2, vx: i < 90 ? 1 : 0, vz: 0, reverse: true },
      step,
      {},
      i,
    );
  expect(s.done).toBe(false);
  expect(s.bay.reversed).toBe(0);
});
