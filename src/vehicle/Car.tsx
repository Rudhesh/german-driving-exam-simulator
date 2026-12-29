import { newMotor, motorway, project } from '@/rules/motorway';
import { newTurn, turning } from '@/rules/turning';
import { assess } from './observation';
import { carPositions, cyclistPositions } from '@/scene/cyclistPositions';
import { pedestrianPositions } from '@/scene/pedestrianPositions';
import { inDriveway } from '@/rules/examReview';
import { inLot } from '@/maps/parking';
import {
  closed,
  crossingStep,
  initialCrossing,
  railMessages,
} from '@/rules/fahrstadtRail';
import circles from '@/maps/data/circles.json';
import railSite from '@/maps/data/rail-crossing.json';
import { useWorld, restart } from '@/maps/world';
import { streetMonitor } from '@/rules/oneWay';
import { monitor } from '@/rules/townDrive';
import { useLanguage } from '@/i18n/language';
import { useInstruments, speedKmh } from '@/hud/instruments';
import { usePreferences } from '@/hud/preferences';
import { updateMotor } from './sound';
import { parkingMode } from '@/maps/parking';
import lot from '@/maps/data/parking.json';
import { beginParking, parkingStep, parkingText } from '@/rules/parkingPractice';
import { drivingNow } from '@/hud/reviewClock';
import { resetLooks, renderedLook, useObservation } from '@/hud/Observations';
import { useSignal } from './signals';
import { Cockpit } from '@/scene/Cockpit';
import { Mirrors } from '@/scene/Mirrors';
import { follow, type View } from '@/scene/cameras';
import { PeugeotPart, Plates } from '@/scene/Peugeot';
import { useFrame } from '@react-three/fiber';
import {
  CuboidCollider,
  RigidBody,
  useBeforePhysicsStep,
  useRapier,
  type RapierRigidBody,
} from '@react-three/rapier';
import { useEffect, useRef, type RefObject } from 'react';
import { Group, DirectionalLight, Mesh, MeshBasicMaterial } from 'three';
import type { DriverInput } from './controls';
import {
  attachVehicle,
  step,
  drive,
  wheelLocations,
  type DriveState,
  type Report,
} from './dynamics';

export type VehicleProps = {
  compactCockpit?: boolean;
  input: RefObject<DriverInput>;
  view: View;
  steeringWheel: RefObject<SVGSVGElement | null>;
  report: Report;
  onReady: () => void;
};

function SignalLights({ side }: { side: number }) {
  const lit = useSignal((s) => s.lit && s.side === (side < 0 ? 'left' : 'right'));
  return (
    <>
      {[-1, 1].map((end) => (
        <mesh
          key={end}
          visible={lit}
          position={[side * 0.652, end > 0 ? 0.221 : 0.027, end > 0 ? 1.865 : -1.79]}
        >
          <boxGeometry args={[0.11, 0.075, 0.06]} />
          <meshBasicMaterial toneMapped={false} color={lit ? '#ffb000' : '#623916'} />
        </mesh>
      ))}
    </>
  );
}

export function Car({
  input,
  report,
  onReady,
  view,
  steeringWheel,
  compactCockpit,
}: VehicleProps) {
  const { eco, evening, quality } = usePreferences();
  const { world, rapier } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const controller = useRef<ReturnType<typeof attachVehicle> | null>(null);
  const state = useRef<DriveState>({ gear: 'D', steering: 0, braking: false });
  const wheels = useRef<Array<Group | null>>([]);
  const brakes = useRef<MeshBasicMaterial>(null);
  const reverse = useRef<Mesh>(null);
  const model = useRef<Group>(null);
  const look = useObservation((s) => s.active);
  const shoulder = look === 'shoulderLeft' || look === 'shoulderRight';
  const map = useWorld((s) => s.map);
  const network = useWorld((s) => s.network);
  const evaluate = useRef<
    ReturnType<typeof streetMonitor> | ReturnType<typeof monitor> | null
  >(null);
  const resetEpoch = useRef(0);
  const crossing = useRef(initialCrossing());
  const session = useRef<ReturnType<typeof beginParking> | null>(null);
  const motor = useRef(newMotor());
  const turn = useRef(newTurn());
  const ticks = useRef(0);
  const overcast = usePreferences(
    (s) => s.weather === 'overcast' || s.weather === 'rain',
  );
  const sun = useRef<DirectionalLight>(null);
  const shadowTime = useRef(-Infinity);

  useEffect(() => {
    if (sun.current && model.current) sun.current.target = model.current;
    const car = attachVehicle(world, body.current!);
    controller.current = car;

    return () => {
      controller.current = null;
      world.removeVehicleController(car);
    };
  }, [world]);

  useBeforePhysicsStep(() => {
    const car = controller.current;
    if (!car) return;

    const resetting = drive(
      car,
      state.current,
      input.current,
      report,
      rapier.QueryFilterFlags.EXCLUDE_DYNAMIC,
      restart(),
    );
    if (resetting) {
      resetEpoch.current++;
      motor.current = newMotor();
      useWorld.setState({ motor: 'join', motorIssues: [] });
      turn.current = newTurn();
      useWorld.setState({ decisions: {}, turn: 'find', turnError: null });
      ticks.current = 0;
      resetLooks();
      const mode = parkingMode(useWorld.getState().start);
      session.current = mode ? beginParking(mode) : null;
      crossing.current = initialCrossing();
      evaluate.current = null;
    }
    const { x, z } = car.chassis().translation(),
      v = car.chassis().linvel();
    const q = car.chassis().rotation();
    const yaw = Math.atan2(2 * (q.w * q.y + q.x * q.z), 1 - 2 * (q.y * q.y + q.x * q.x));
    if (useWorld.getState().mockExam) {
      if (inDriveway(x, z) || inLot(x, z)) session.current ??= beginParking('reverseBay');
      else if (z < 185 || x > 50) session.current = null;
    }
    const parking = session.current
      ? parkingStep(
          session.current,
          { x, z, yaw, vx: v.x, vz: v.z, reverse: state.current.gear === 'R' },
          step,
          useObservation.getState().history,
          drivingNow(),
        )
      : null;
    const worldState = useWorld.getState();
    if ((worldState.start === 5 || worldState.mockExam) && z > 1000 && x > 1100) {
      const history = useObservation.getState().history,
        time = drivingNow();
      const pos = project(x, z);
      let front = Infinity,
        back = Infinity;
      for (const c of carPositions.values()) {
        const q = project(c.x, c.z);
        if (Math.abs(q.t - (pos.t > 5.25 ? 7 : 3.5)) > 1.6) continue;
        if (q.s > pos.s) front = Math.min(front, q.s - pos.s);
        else back = Math.min(back, pos.s - q.s);
      }
      motorway(
        motor.current,
        {
          x,
          z,
          speed: Math.hypot(v.x, v.z),
          side: useSignal.getState().side,
          left: assess('left', history, time) === 'Checks complete',
          right: assess('right', history, time) === 'Checks complete',
          front,
          back,
        },
        step,
      );
      if (
        worldState.motor !== motor.current.phase ||
        worldState.motorIssues.length !== motor.current.issues.length
      )
        useWorld.setState({
          motor: motor.current.phase,
          motorIssues: [...motor.current.issues],
        });
    }
    if (worldState.start === 14 || worldState.mockExam) {
      const history = useObservation.getState().history,
        time = drivingNow();
      const near = (p: { x: number; z: number }) => Math.hypot(x - p.x, z - p.z) < 6;
      const danger =
        z > 749 &&
        z < 830 &&
        [
          ...carPositions.values(),
          ...pedestrianPositions.values(),
          ...cyclistPositions.values(),
        ].some(near);
      turning(
        turn.current,
        {
          x,
          z,
          yaw,
          speed: Math.hypot(v.x, v.z),
          reverse: state.current.gear === 'R',
          signal: useSignal.getState().side === 'right',
          checked: assess('reverse', history, time) === 'Checks complete',
          rechecked:
            (history.shoulderLeft ?? 0) > turn.current.checkedAt &&
            (history.left ?? 0) > turn.current.checkedAt,
          danger,
          time,
        },
        step,
      );
      if (
        worldState.turn !== turn.current.phase ||
        worldState.turnError !== turn.current.error
      )
        useWorld.setState({ turn: turn.current.phase, turnError: turn.current.error });
    }
    const { early, stopped } = crossing.current;
    const rail = crossingStep(crossing.current, x, z, v.x, step);
    const fault =
      rail.stopped && !stopped ? 'stopped' : rail.early && !early ? 'early' : null;
    useWorld.setState({
      ...(fault
        ? { incident: { kind: 'rail' as const, message: railMessages[fault] } }
        : {}),
      parking,
      ...(parking?.fault
        ? { incident: { kind: 'parking' as const, message: parkingText.look } }
        : {}),
      railTime: rail.time,
      railCue:
        rail.side && rail.side * (railSite.x - x) > 0 && Math.abs(z - railSite.z) < 4
          ? closed(rail)
            ? 'wait'
            : 'clear'
          : null,
      x,
      z,
      signalSample: {
        x,
        z,
        yaw,
        seconds: ++ticks.current * step,
        reset: resetEpoch.current,
        braking: state.current.braking,
        speedMps: Math.hypot(v.x, v.z),
      },
    });
    const speed = speedKmh(v);
    if (useInstruments.getState().speed !== speed) useInstruments.setState({ speed });
    const keys = input.current.held;
    updateMotor(
      speed,
      state.current.gear === 'R',
      state.current.braking,
      keys.has('KeyW') || keys.has('ArrowUp') || keys.has('TouchAccelerate'),
    );
    evaluate.current ??= network ? streetMonitor(network) : map ? monitor(map) : null;
    const result = evaluate.current?.(x, z, v.x, v.z, state.current.gear === 'R');
    if (result && network) {
      useWorld.setState({ incident: { kind: 'direction', message: result.message } });
    } else if (result) {
      useWorld.setState((s) => ({ faults: s.faults + 1 }));
      const lang = useLanguage.getState().lang;
      report(state.current.gear, result.message[lang]);
      if (useWorld.getState().voice && window.speechSynthesis) {
        const msg = new SpeechSynthesisUtterance(result.message[lang]);
        msg.lang = lang === 'de' ? 'de-DE' : 'en-GB';
        window.speechSynthesis.speak(msg);
      }
    }
  });
  // A submitted WebGL frame can still be queued behind shader compilation.
  // Poll once per frame without blocking the browser or reading pixels back.
  const startup = useRef<{ submitted: boolean; fence: WebGLSync | null; ready: boolean }>(
    { submitted: false, fence: null, ready: false },
  );
  useFrame(({ camera, size, gl }) => {
    const car = controller.current;
    const chassis = model.current?.parent;
    if (!car || !chassis) return;
    const stage = startup.current;
    if (!stage.ready && ticks.current > 0) {
      const context = gl.getContext() as WebGL2RenderingContext;
      if (!stage.submitted) stage.submitted = true;
      else if (!stage.fence && context.fenceSync) {
        stage.fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0);
        context.flush();
        if (!stage.fence) {
          stage.ready = true;
          onReady();
        }
      } else if (
        !stage.fence ||
        context.clientWaitSync(stage.fence, 0, 0) !== context.TIMEOUT_EXPIRED
      ) {
        context.deleteSync(stage.fence);
        stage.ready = true;
        onReady();
      }
    }
    const { x, y, z } = chassis.position;
    const goal = session.current ? lot[session.current.mode] : undefined;
    follow(
      camera,
      chassis,
      view,
      size.width < size.height,
      goal && Math.hypot(x - goal.x, z - goal.z) < 14 ? goal : undefined,
    );
    if (view === 'Top-down' && !goal) {
      const round = circles.find((r) => Math.hypot(x - r.x, z - r.z) < 44);
      if (round) {
        const d = Math.hypot(x - round.x, z - round.z);
        const zoom = Math.min(1, (44 - d) / 12);
        camera.position.x += (round.x - camera.position.x) * 0.48 * zoom;
        camera.position.z += (round.z - camera.position.z) * 0.48 * zoom;
        camera.position.y += (round.radius * 2.9 + 17) * zoom;
      }
    }
    if (shoulder) {
      camera.rotation.y += look === 'shoulderLeft' ? 2.04 : -2.04;
      camera.rotation.x = -0.14;
      renderedLook(look);
    }
    if (steeringWheel.current)
      steeringWheel.current.style.setProperty(
        'transform',
        'rotate(' + -state.current.steering * 360 + 'deg)',
      );
    if (sun.current) {
      const light = sun.current;
      const now = performance.now();
      // Keep the full shadow map, but reuse it between mobile frames.
      light.shadow.autoUpdate = !compactCockpit || quality === 'high';
      if (
        light.shadow.autoUpdate ||
        now - shadowTime.current >= 1000 / 25 ||
        Math.abs(light.position.x - x + 16.4) > 3 ||
        Math.abs(light.position.z - z - 40) > 3
      ) {
        shadowTime.current = now;
        light.shadow.needsUpdate = true;
      }
      light.position.set(x - 16.4, y + (evening ? 10 : 12.8), z + 40);
    }
    wheels.current.forEach((wheel, i) => {
      if (!wheel) return;
      wheel.position.y = -(car.wheelSuspensionLength(i) ?? 0.3);
      wheel.rotation.y = car.wheelSteering(i) ?? 0;
      wheel.children[0].rotation.x = car.wheelRotation(i) ?? 0;
    });
    if (brakes.current)
      brakes.current.color.set(state.current.braking ? '#ff3725' : '#78131b');
    if (reverse.current) reverse.current.visible = state.current.gear === 'R';
  }, -1);

  return (
    <>
      {view === 'Driver' && !shoulder && (
        <>
          <Cockpit state={state} compact={compactCockpit} />
          <Mirrors model={model} compact={compactCockpit} />
        </>
      )}
      <directionalLight
        ref={sun}
        intensity={overcast ? 1.32 : evening ? 2.45 : 3.5}
        color={evening ? '#ffb079' : '#fff0d6'}
        castShadow={!eco}
        shadow-radius={2.5}
        shadow-mapSize={quality === 'high' ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-38}
        shadow-camera-right={38}
        shadow-camera-top={32}
        shadow-camera-bottom={-32}
        shadow-camera-far={100}
        shadow-normalBias={0.025}
        shadow-bias={-0.00015}
      />
      <RigidBody
        ref={body}
        position={[restart().position.x, 0.62, restart().position.z]}
        rotation={[0, 2 * Math.atan2(restart().rotation.y, restart().rotation.w), 0]}
        colliders={false}
        canSleep={false}
        ccd
        onCollisionEnter={({ other }) => {
          if (other.rigidBodyObject?.name === 'parked') {
            if (session.current?.bay.phase === 'hit') return;
            if (session.current) session.current.bay.phase = 'hit';
            useWorld.setState({
              incident: { kind: 'collision', message: parkingText.hit },
            });
            return;
          }
          if (!other.rigidBody?.isKinematic()) return;
          if (turn.current.phase !== 'find' && turn.current.phase !== 'pass')
            turn.current.error ??= 'hit';
          useWorld.setState({
            incident: {
              kind: 'collision',
              message: {
                en: 'Contact with another road user. Brake and check the way ahead.',
                de: 'Zusammenstoß mit einem Verkehrsteilnehmer. Bremse und prüfe den Fahrweg.',
              },
            },
          });
        }}
        linearDamping={0.022}
        angularDamping={1.8}
      >
        <CuboidCollider args={[0.86, 0.29, 1.96]} mass={1200} />
        <group ref={model} name="learner-car" visible={view !== 'Driver'}>
          <PeugeotPart />
          <Plates />
          <mesh position={[0, 0.731, 1.362]}>
            <boxGeometry args={[0.53, 0.042, 0.034]} />
            <meshBasicMaterial ref={brakes} toneMapped={false} color="#a50f1f" />
          </mesh>
          <mesh ref={reverse} visible={false} position={[0, 0.027, 1.964]}>
            <boxGeometry args={[0.35, 0.06, 0.03]} />
            <meshBasicMaterial toneMapped={false} color="#fff9e6" />
          </mesh>
          <SignalLights side={-1} />
          <SignalLights side={1} />
          {wheelLocations.map(({ x, z }, i) => (
            <group
              key={i}
              position={[Math.sign(x) * 0.702, -0.3, z < 0 ? -1.178 : 1.355]}
              ref={(node) => {
                wheels.current[i] = node;
              }}
            >
              <group>
                <group rotation={[0, x > 0 ? Math.PI : 0, 0]}>
                  <PeugeotPart wheel />
                </group>
              </group>
            </group>
          ))}
        </group>
      </RigidBody>
    </>
  );
}
