import { useEffect, useMemo, useRef, useState } from 'react';
import { useBeforePhysicsStep } from '@react-three/rapier';
import { RigidBody, CuboidCollider, type RapierRigidBody } from '@react-three/rapier';
import { Quaternion, Vector3, AnimationMixer } from 'three';
import { useGLTF } from '@react-three/drei';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { WalkTiming, WalkerStatus } from '@/rules/pedestrians';
import {
  shouldRelease,
  occupiesCrossing,
  journeyStep,
  newJourney,
} from '@/rules/pedestrianJourney';
import { bikePath, bikePose, type BikePoint } from '@/rules/cyclists';

import { useWorld } from '@/maps/world';
import { carPositions } from './cyclistPositions';
import { pedestrianPositions, pedestrianStatuses } from './pedestrianPositions';
type Route = {
  id: string;
  points: BikePoint[];
  trigger: number;
  timing?: WalkTiming;
  waitDistance?: number;
  kind: string;
};
type Data = { routes: Route[]; bus: { x: number; z: number; w: number; d: number } };
export function FahrstadtPedestrians() {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => {
    const c = new AbortController();
    fetch('/maps/fahrstadt/pedestrians.json', { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error('pedestrians');
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (!c.signal.aborted) console.error(e);
      });
    return () => c.abort();
  }, []);
  if (!data) return null;
  const b = data.bus;
  return (
    <>
      {data.routes.map((r) => (
        <Crowd key={r.id} route={r} />
      ))}
      <RigidBody type="fixed" colliders={false} position={[b.x, 1.5, b.z]}>
        <CuboidCollider args={[b.w / 2, 1.5, b.d / 2]} />
        <mesh>
          <boxGeometry args={[b.w, 3, b.d]} />
          <meshStandardMaterial color="#e4c34d" />
        </mesh>
        <mesh position={[0, 0.65, 0]}>
          <boxGeometry args={[b.w + 0.02, 0.8, b.d - 0.3]} />
          <meshStandardMaterial color="#405665" />
        </mesh>
      </RigidBody>
    </>
  );
}
const variants = ['casual', 'longsleeve', 'shirt', 'suit'];
function Crowd({ route }: { route: Route }) {
  const index = route.id.split('').reduce((n, c) => n + c.charCodeAt(0), 0);
  const count = route.kind === 'hidden' ? 1 : 1 + (index % 3);
  const statuses = useMemo(() => new Map<string, WalkerStatus>(), []);
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Walker
          key={i}
          route={route}
          index={i}
          count={count}
          variant={variants[(index + i) % 4]}
          statuses={statuses}
        />
      ))}
    </>
  );
}
function Walker({
  route,
  index,
  count,
  variant,
  statuses,
}: {
  route: Route;
  index: number;
  count: number;
  variant: string;
  statuses: Map<string, WalkerStatus>;
}) {
  const id = `${route.id}-${index}`;
  const { path, wait, crossingLength } = useMemo(() => {
    const a = route.points.at(-2)!,
      b = route.points.at(-1)!;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const nx = -(b[1] - a[1]) / length,
      nz = (b[0] - a[0]) / length;
    const offset = (index - (count - 1) / 2) * 0.65;
    const shift = (p: BikePoint): BikePoint => [p[0] + nx * offset, p[1] + nz * offset];
    const approach: BikePoint[] =
      route.kind === 'hidden'
        ? route.points.slice(0, -1)
        : [[a[0] + nx * (5 + index * 1.1), a[1] + nz * (5 + index * 1.1)], a];
    const points = [...approach, b, [b[0] - nx * 7, b[1] - nz * 7] as BikePoint].map(
      shift,
    );
    return {
      path: bikePath(points),
      wait: bikePath(approach).length,
      crossingLength: length,
    };
  }, [route, index, count]);
  const state = useRef(newJourney());
  const body = useRef<RapierRigidBody>(null);
  const { scene, animations } = useGLTF(`/town/walker-${variant}.glb`);
  const actor = useMemo(() => {
    const model = clone(scene);
    model.traverse((o) => {
      o.frustumCulled = false;
    });
    const mixer = new AnimationMixer(model);
    const idle = mixer.clipAction(animations.find((a) => a.name === 'Idle')!).play();
    const walk = mixer.clipAction(animations.find((a) => a.name === 'Walk')!).play();
    walk.weight = 0;
    return {
      model,
      animate(visible: boolean, moving: boolean, crossing: boolean, dt: number) {
        model.visible = visible;
        if (!visible) return;
        walk.weight = Number(moving);
        idle.weight = Number(!moving);
        mixer.update(dt);
        model.position.y = crossing ? 0 : 0.12;
      },
    };
  }, [scene, animations]);
  const q = useMemo(() => new Quaternion(), []);
  const axis = useMemo(() => new Vector3(0, 1, 0), []);
  const start = bikePose(path, 0);
  useEffect(
    () => () => {
      pedestrianPositions.delete(id);
      statuses.delete(id);
      pedestrianStatuses.delete(route.id);
    },
    [id, route.id, statuses],
  );
  useBeforePhysicsStep((world) => {
    const player = useWorld.getState();
    const old = state.current;
    const kerb = bikePose(path, wait);
    const end = bikePose(path, path.length);
    if (
      old.done &&
      [start, end].every((p) => Math.hypot(player.x - p.x, player.z - p.z) > 180)
    )
      state.current = newJourney();
    const speed = 1.28 + index * 0.09;
    const nearPlayer = Math.hypot(player.x - kerb.x, player.z - kerb.z);
    const queuedCar =
      !route.timing &&
      old.distance >= wait - 0.01 &&
      !old.released &&
      shouldRelease(nearPlayer, route.trigger, kerb, carPositions.values());
    const next = journeyStep(
      state.current,
      nearPlayer < 110 || queuedCar || state.current.released ? world.timestep : 0,
      speed,
      wait,
      path.length,
      crossingLength,
      player.signalSample?.seconds ?? 0,
      queuedCar || nearPlayer <= route.trigger,
      route.timing,
    );
    state.current = next;
    const p = bikePose(path, next.distance);
    const crossing = next.released && next.distance < wait + crossingLength;
    const status = {
      waiting: !route.timing && !next.released && next.distance >= wait - 0.01,
      crossing,
      visible: route.kind !== 'hidden' || next.distance >= wait - 0.01,
    };
    statuses.set(id, status);
    const all = [...statuses.values()];
    pedestrianStatuses.set(route.id, {
      waiting: all.some((s) => s.waiting),
      crossing: all.some((s) => s.crossing),
      visible: all.some((s) => s.visible && (s.waiting || s.crossing)),
    });
    if (occupiesCrossing(status)) pedestrianPositions.set(id, p);
    else pedestrianPositions.delete(id);
    body.current?.setNextKinematicTranslation({ x: p.x, y: next.done ? -10 : 0, z: p.z });
    body.current?.setNextKinematicRotation(q.setFromAxisAngle(axis, p.yaw));
    actor.animate(
      !next.done && Math.hypot(player.x - p.x, player.z - p.z) < 180,
      next.distance > old.distance,
      crossing,
      world.timestep,
    );
  });
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={[start.x, 0, start.z]}
    >
      <CuboidCollider args={[0.25, 0.85, 0.25]} position={[0, 0.85, 0]} />
      <primitive object={actor.model} scale={0.37} rotation={[0, Math.PI, 0]} />
    </RigidBody>
  );
}
