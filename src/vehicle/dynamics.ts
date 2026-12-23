import { inLot } from '../maps/parking';
import { spaces } from './parking';
import { bay } from './pullOut';
import { leftSpawn } from './leftTurn';
import { railSpawn } from './rail';
import { directionStart } from './directions';
import { circleSpawn } from './circle';
import { lessonStart } from './priority';
import { onStreet } from '../scene/streets';
import { cancelSignal } from './signals';
import type { RapierContext, RapierRigidBody } from '@react-three/rapier';
import type { DriverInput, Gear } from './controls';

export const step = 1 / 60;
export const spawn = { x: 1.75, y: 0.62, z: 0 };
export const wheelRadius = 0.32;
export const wheelLocations = [
  { x: -0.8, y: 0, z: -1.25 },
  { x: 0.8, y: 0, z: -1.25 },
  { x: -0.8, y: 0, z: 1.39 },
  { x: 0.8, y: 0, z: 1.39 },
];
type World = RapierContext['world'];

export function attachVehicle(world: World, body: RapierRigidBody) {
  const car = world.createVehicleController(body);
  car.indexUpAxis = 1;
  car.setIndexForwardAxis = 2;
  wheelLocations.forEach((mount, i) => {
    // The axle points along +X, so positive engine force propels the car along -Z.
    car.addWheel(mount, { x: 0, y: -1, z: 0 }, { x: 1, y: 0, z: 0 }, 0.36, wheelRadius);
    car.setWheelSuspensionStiffness(i, 33);
    car.setWheelSuspensionCompression(i, 4);
    car.setWheelSuspensionRelaxation(i, 5);
    car.setWheelMaxSuspensionTravel(i, 0.18);
    car.setWheelFrictionSlip(i, 2.2);
  });
  return car;
}

type Controller = ReturnType<typeof attachVehicle>;
export type DriveState = { gear: Gear; steering: number; braking: boolean };
export type Report = (gear: Gear, message?: string) => void;

const zero = { x: 0, y: 0, z: 0 };
export function drive(
  car: Controller,
  state: DriveState,
  input: DriverInput,
  report: Report,
  filter: number,
  townStart?: {
    manoeuvre?: boolean;
    position: typeof spawn;
    rotation: { x: number; y: number; z: number; w: number };
  },
) {
  const body = car.chassis();
  const pos = body.translation();
  const outside =
    (townStart
      ? Math.abs(pos.x) > 5500 || Math.abs(pos.z) > 5500
      : !onStreet(pos.x, pos.z)) || pos.y < -1;
  const resetting = input.reset || outside;
  if (resetting) {
    cancelSignal();
    const practice = input.reset && input.practice;
    input.practice = false;
    const positions = {
      circle: circleSpawn,
      priority: lessonStart,
      rail: railSpawn,
      leftTurn: leftSpawn,
      pullOut: bay,
      parallel: spaces.parallel.start,
      reverseBay: spaces.reverseBay.start,
    };
    const start =
      townStart ??
      (!practice
        ? { position: spawn, rotation: { ...zero, w: 1 } }
        : practice === 'circle' ||
            practice === 'rail' ||
            practice === 'priority' ||
            practice === 'parallel' ||
            practice === 'reverseBay' ||
            practice === 'pullOut' ||
            practice === 'leftTurn'
          ? {
              position: positions[practice],
              rotation:
                practice === 'priority'
                  ? { ...zero, y: -Math.SQRT1_2, w: Math.SQRT1_2 }
                  : { ...zero, w: 1 },
            }
          : directionStart(practice));
    body.setTranslation(start.position, true);
    body.setRotation(start.rotation, true);
    body.setLinvel(zero, true);
    body.setAngvel(zero, true);
    input.held.clear();
    input.reset = false;
    input.shift = null;
    state.gear = 'D';
    state.steering = 0;
    report('D', practice ? '' : outside ? 'Off road · Back at start' : 'Car reset');
  }
  const v = body.linvel();
  const speed = Math.hypot(v.x, v.z);
  if (input.shift) {
    const target =
      input.shift === 'toggle' ? (state.gear === 'D' ? 'R' : 'D') : input.shift;
    input.shift = null;
    if (target !== state.gear) {
      if (speed > 0.15) report(state.gear, 'Stop before shifting');
      else {
        state.gear = target;
        report(target);
      }
    }
  }

  const keys = input.held;
  const left = keys.has('KeyA') || keys.has('ArrowLeft') || keys.has('TouchLeft');
  const right = keys.has('KeyD') || keys.has('ArrowRight') || keys.has('TouchRight');
  const target = ((Number(left) - Number(right)) * 0.52) / (1 + 0.026 * speed * speed);
  const rate = target === 0 ? 2.8 : 1.45;
  state.steering += Math.max(
    -rate * step,
    Math.min(rate * step, target - state.steering),
  );

  state.braking =
    input.inactive ||
    keys.has('Space') ||
    keys.has('KeyS') ||
    keys.has('ArrowDown') ||
    keys.has('TouchBrake');
  const throttle =
    !state.braking &&
    (keys.has('KeyW') || keys.has('ArrowUp') || keys.has('TouchAccelerate'));
  const forward = state.gear === 'D';
  const parking = townStart ? !!townStart.manoeuvre && inLot(pos.x, pos.z) : pos.x > 61;
  const limit = parking ? 1.8 : forward ? (townStart ? 40 : 16) : 4.5;
  const force = throttle
    ? (forward ? (townStart ? 1050 / (1 + (speed / 24) ** 2) : 1150) : -750) *
      Math.min(1, Math.max(0, limit - speed))
    : 0;
  for (let i = 0; i < 4; i++) {
    car.setWheelSteering(i, i < 2 ? state.steering : 0);
    car.setWheelEngineForce(i, force);
    car.setWheelBrake(i, state.braking ? 40 : throttle ? 0 : 3);
  }
  car.updateVehicle(step, filter);
  return resetting;
}
