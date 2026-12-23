import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { cyclistRoster, type Rider } from './cyclistRoster';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useBeforePhysicsStep } from '@react-three/rapier';
import { RigidBody, CuboidCollider, type RapierRigidBody } from '@react-three/rapier';
import { AnimationMixer, Quaternion, Vector3, Group } from 'three';
import {
  bikeExit,
  bikePath,
  bikePose,
  cyclistAdvance,
  type BikePoint,
} from '@/rules/cyclists';
import { useWorld } from '@/maps/world';
import { carPositions, cyclistPositions } from './cyclistPositions';
type Route = {
  id: string;
  road: string;
  kind: string;
  points: BikePoint[];
  speed: number;
};
export function FahrstadtCyclists() {
  const [routes, setRoutes] = useState<(Route & { rider: Rider })[]>([]);
  useEffect(() => {
    const c = new AbortController();
    fetch('/maps/fahrstadt/cyclists.json', { signal: c.signal })
      .then((r) => {
        if (!r.ok) throw Error('cyclists');
        return r.json();
      })
      .then((data: Route[]) => {
        if (c.signal.aborted) return;
        const roster = cyclistRoster(data.length);
        setRoutes(data.map((route, i) => ({ ...route, rider: roster[i] })));
      })
      .catch((e) => {
        if (!c.signal.aborted) console.error(e);
      });
    return () => c.abort();
  }, []);
  return (
    <>
      {routes.map((r) => (
        <Cyclist key={r.id} route={r} />
      ))}
    </>
  );
}
function Cyclist({ route }: { route: Route & { rider: Rider } }) {
  const path = useMemo(
    () => bikePath(bikeExit(route.points, route.kind === 'mixed')),
    [route],
  );
  const rideLength = path.lengths[route.points.length - 1];
  const initialDistance =
    route.kind === 'mixed' && route.id.endsWith('-0') ? rideLength * 0.25 : 0;
  const distance = useRef(initialDistance);
  const body = useRef<RapierRigidBody>(null);
  const q = useMemo(() => new Quaternion(), []);
  const axis = useMemo(() => new Vector3(0, 1, 0), []);
  const start = bikePose(path, initialDistance);
  useEffect(
    () => () => {
      cyclistPositions.delete(route.id);
    },
    [route.id],
  );
  useBeforePhysicsStep((world) => {
    const player = useWorld.getState();
    const end = bikePose(path, path.length),
      origin = bikePose(path, 0);
    // Recycle only beyond the fog, never through the learner or into a vehicle.
    if (
      distance.current >= path.length &&
      [end, origin].every((pt) => Math.hypot(pt.x - player.x, pt.z - player.z) > 170) &&
      !Array.from(carPositions.values()).some(
        (v) => Math.hypot(v.x - origin.x, v.z - origin.z) < 30,
      )
    ) {
      distance.current = 0;
      body.current?.setTranslation({ x: origin.x, y: 0, z: origin.z }, true);
    }
    let clearance = path.length - distance.current;
    for (let d = 0; d <= Math.min(10, clearance); d += 0.5) {
      const p = bikePose(path, distance.current + d);
      if (Math.hypot(p.x - player.x, p.z - player.z) < 2) {
        clearance = Math.max(0, d - 3);
        break;
      }
    }
    distance.current = cyclistAdvance(
      distance.current,
      path.length,
      route.speed,
      clearance,
      world.timestep,
    );
    const p = bikePose(path, distance.current);
    cyclistPositions.set(route.id, {
      ...p,
      speedMps: clearance > 0 && distance.current < path.length ? route.speed : 0,
      outsideTown: false,
      road: route.road,
      shared: route.kind === 'mixed',
      junctionDistance: rideLength - distance.current + 35,
    });
    body.current?.setNextKinematicTranslation({ x: p.x, y: 0, z: p.z });
    body.current?.setNextKinematicRotation(q.setFromAxisAngle(axis, p.yaw));
  });
  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={[start.x, 0, start.z]}
      rotation={[0, start.yaw, 0]}
    >
      <CuboidCollider args={[0.35, 0.85, 0.9]} position={[0, 0.85, 0]} />
      <Bicycle rider={route.rider} distance={distance} />
    </RigidBody>
  );
}

export function Bicycle({
  rider,
  distance,
}: {
  rider: Rider;
  distance: { current: number };
}) {
  const { scene, animations } = useGLTF('/models/cyclists/' + rider + '.glb');
  const root = useRef<Group>(null);
  const bike = useMemo(() => {
    const model = clone(scene);
    const mixer = new AnimationMixer(model);
    const wheels = ['tireShape1', 'tireShape2'].map((name) => {
      const wheel = model.getObjectByName(name)!;
      return { wheel, initial: wheel.rotation.x };
    });
    return {
      model,
      mixer,
      spin(angle: number) {
        for (const { wheel, initial } of wheels) wheel.rotation.x = initial + angle;
      },
    };
  }, [scene]);
  useEffect(() => {
    const action = bike.mixer.clipAction(animations[0]);
    action.play();
    return () => {
      action.stop();
      bike.mixer.uncacheRoot(bike.model);
    };
  }, [bike, animations]);
  const last = useRef(-1);
  useFrame(({ camera }) => {
    if (!root.current) return;
    root.current.updateWorldMatrix(true, false);
    const { elements } = root.current.matrixWorld;
    const x = elements[12],
      z = elements[14];
    const dx = x - camera.position.x,
      dz = z - camera.position.z;
    const range = dx * dx + dz * dz;
    root.current.visible = range < 190 * 190;
    if (!root.current.visible || distance.current === last.current) return;
    last.current = distance.current;
    const small = rider === 'child';
    bike.mixer.setTime((distance.current / (small ? 3.1 : 4.3)) % 1);
    bike.spin(distance.current / (small ? 0.253 : 0.35));
  });
  return (
    <group ref={root} rotation={[0, Math.PI, 0]} position={[0, 0.012, 0]} dispose={null}>
      <primitive object={bike.model} />
    </group>
  );
}
